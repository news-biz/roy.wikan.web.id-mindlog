/**
 * ============================================================================
 * Mind Log — Cloudflare Worker API (Mode B: Cloudflare D1 + Worker)
 * ============================================================================
 * Binding yang diperlukan di Cloudflare Dashboard / wrangler.toml:
 *   - D1 Database binding: DB
 *   - Secret (Environment Variable): ADMIN_SECRET (password/token admin Anda)
 *   - Opsional Variable: ALLOWED_ORIGIN (misal: "https://catatan.domainanda.com"
 *     atau "*" untuk tahap uji coba awal)
 *   - Opsional Variable: SITE_BASE_URL (untuk /sitemap.xml dan /robots.txt)
 *   - Opsional Variable: ADSENSE_PUBLISHER_ID (misal: "ca-pub-1234567890123456" untuk /ads.txt)
 * ============================================================================
 */

const MAX_IMAGE_BYTES = 550 * 1024; // Batas aman ukuran WebP Base64 di row D1 (~550 KB)
const MAX_NOTE_PAYLOAD_BYTES = 1024 * 1024; // 1 MB max body JSON
const MAX_CONFIG_PAYLOAD_BYTES = 128 * 1024; // 128 KB max body untuk config tampilan, banner rotator & situs
const MAX_SMALL_PAYLOAD_BYTES = 4096; // 4 KB max body untuk auth/track

// Pengaturan Anti-Brute-Force & Anti-Flood L7
const AUTH_MAX_FAILURES = 5;
const AUTH_WINDOW_MS = 5 * 60 * 1000; // 5 menit
const AUTH_LOCKOUT_MS = 15 * 60 * 1000; // 15 menit blokir setelah 5 gagal
const PUBLIC_TRACK_LIMIT_PER_MIN = 20;

const isolateAuthGuard = new Map();
const isolateTrackGuard = new Map();

function parseAllowedOrigins(env) {
  const raw = String(env.ALLOWED_ORIGIN || '*').trim();
  if (!raw || raw === '*') return ['*'];
  return raw
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

function isOriginAllowed(request, env) {
  const allowedList = parseAllowedOrigins(env);
  if (allowedList.includes('*')) return true;
  const reqOrigin = (request.headers.get('Origin') || '').trim().replace(/\/+$/, '');
  if (!reqOrigin) return true; // Non-browser / direct server requests
  return allowedList.includes(reqOrigin);
}

function corsHeaders(request, env) {
  const allowedList = parseAllowedOrigins(env);
  const reqOrigin = (request.headers.get('Origin') || '').trim().replace(/\/+$/, '');
  const isWildcard = allowedList.includes('*');

  let allowOrigin = '*';
  if (!isWildcard) {
    allowOrigin = allowedList.includes(reqOrigin) ? reqOrigin : allowedList[0] || '';
  }

  const headers = {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  };
  if (!isWildcard) {
    headers['Vary'] = 'Origin';
  }
  return headers;
}

function jsonResponse(data, status, request, env, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders(request, env),
      ...extraHeaders,
    },
  });
}

async function readJsonWithLimit(request, maxBytes) {
  const contentLength = Number(request.headers.get('Content-Length') || 0);
  if (contentLength > maxBytes) {
    throw new Error('PAYLOAD_TOO_LARGE');
  }
  const text = await request.text();
  if (text.length > maxBytes) {
    throw new Error('PAYLOAD_TOO_LARGE');
  }
  if (!text.trim()) return {};
  return JSON.parse(text);
}

async function getHashedClientIp(request, env) {
  const ip =
    request.headers.get('CF-Connecting-IP') ||
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
    'unknown';
  const salt = String(env.ADMIN_SECRET || 'mindlog-ip-salt').slice(0, 16);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${ip}`));
  return Array.from(new Uint8Array(digest))
    .slice(0, 16)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function checkAuthLockout(ipHash, env) {
  const now = Date.now();
  const mem = isolateAuthGuard.get(ipHash);
  if (mem && mem.lockedUntil > now) {
    return Math.ceil((mem.lockedUntil - now) / 1000);
  }

  try {
    const row = await env.DB.prepare(
      'SELECT failures, window_start, locked_until FROM auth_rate_limits WHERE ip_hash = ?1 LIMIT 1'
    )
      .bind(ipHash)
      .first();
    if (row && row.locked_until) {
      const lockTs = Date.parse(row.locked_until);
      if (Number.isFinite(lockTs) && lockTs > now) {
        isolateAuthGuard.set(ipHash, {
          failures: Number(row.failures || AUTH_MAX_FAILURES),
          windowStart: Date.parse(row.window_start) || now,
          lockedUntil: lockTs,
        });
        return Math.ceil((lockTs - now) / 1000);
      }
    }
  } catch {
    // Jika tabel auth_rate_limits belum dimigrasi, tetap gunakan penjagaan in-memory isolate
  }
  return 0;
}

async function recordAuthFailure(ipHash, env) {
  const now = Date.now();
  const prev = isolateAuthGuard.get(ipHash);
  let failures = 1;
  let windowStart = now;

  if (prev && now - prev.windowStart <= AUTH_WINDOW_MS) {
    failures = prev.failures + 1;
    windowStart = prev.windowStart;
  }

  const lockedUntil = failures >= AUTH_MAX_FAILURES ? now + AUTH_LOCKOUT_MS : 0;
  isolateAuthGuard.set(ipHash, { failures, windowStart, lockedUntil });

  try {
    await env.DB.prepare(
      `INSERT INTO auth_rate_limits (ip_hash, failures, window_start, locked_until)
       VALUES (?1, ?2, ?3, ?4)
       ON CONFLICT(ip_hash) DO UPDATE SET
         failures = excluded.failures,
         window_start = excluded.window_start,
         locked_until = excluded.locked_until`
    )
      .bind(
        ipHash,
        failures,
        new Date(windowStart).toISOString(),
        lockedUntil ? new Date(lockedUntil).toISOString() : null
      )
      .run();
  } catch {
    // Abaikan jika tabel belum tersedia
  }
}

async function clearAuthFailures(ipHash, env) {
  isolateAuthGuard.delete(ipHash);
  try {
    await env.DB.prepare('DELETE FROM auth_rate_limits WHERE ip_hash = ?1').bind(ipHash).run();
  } catch {
    // ignore
  }
}

function isPublicWriteFlood(ipHash) {
  const now = Date.now();
  const entry = isolateTrackGuard.get(ipHash);
  if (!entry || now - entry.windowStart > 60_000) {
    isolateTrackGuard.set(ipHash, { count: 1, windowStart: now });
    if (isolateTrackGuard.size > 2000) {
      // Pangkas entri lama agar memori Worker tetap ringan
      const oldestKey = isolateTrackGuard.keys().next().value;
      if (oldestKey) isolateTrackGuard.delete(oldestKey);
    }
    return false;
  }
  entry.count += 1;
  return entry.count > PUBLIC_TRACK_LIMIT_PER_MIN;
}

function isValidSlug(slug) {
  return /^[a-z0-9][a-z0-9-]{0,120}$/.test(slug);
}

function detectBot(userAgent) {
  const ua = (userAgent || '').toLowerCase();
  const bots = [
    [/googlebot|adsbot-google|apis-google/, 'Googlebot'],
    [/bingbot|msnbot/, 'Bingbot'],
    [/yandexbot/, 'YandexBot'],
    [/duckduckbot/, 'DuckDuckBot'],
    [/baiduspider/, 'Baiduspider'],
    [/gptbot|chatgpt-user|oai-searchbot/, 'GPTBot'],
    [/claudebot|anthropic/, 'ClaudeBot'],
    [/ahrefsbot/, 'AhrefsBot'],
    [/semrushbot/, 'SemrushBot'],
    [/facebookexternalhit|twitterbot|whatsapp|telegrambot|slackbot/, 'SocialPreviewBot'],
    [/bot|crawl|spider|slurp/, 'CrawlerLainnya'],
  ];

  for (const [regex, label] of bots) {
    if (regex.test(ua)) {
      return { viewerType: 'bot', botName: label };
    }
  }
  return { viewerType: 'human', botName: null };
}

async function timingSafeEqual(a, b) {
  const enc = new TextEncoder();
  const aBytes = enc.encode(a || '');
  const bBytes = enc.encode(b || '');
  const aHash = new Uint8Array(await crypto.subtle.digest('SHA-256', aBytes));
  const bHash = new Uint8Array(await crypto.subtle.digest('SHA-256', bBytes));
  let diff = 0;
  for (let i = 0; i < aHash.length; i++) {
    diff |= aHash[i] ^ bHash[i];
  }
  return diff === 0 && a.length > 0 && b.length > 0;
}

async function isAuthorized(request, env) {
  const secret = env.ADMIN_SECRET;
  if (!secret) return false;
  const authHeader = request.headers.get('Authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  return timingSafeEqual(token, secret);
}

function mapRowToNote(row) {
  let tags = [];
  try {
    tags = JSON.parse(row.tags_json || '[]');
  } catch {
    tags = [];
  }
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    contentMd: row.content_md,
    tags,
    status: row.status,
    hasLockedBlocks: Boolean(row.has_locked_blocks),
    lockedCount: Number(row.locked_count || 0),
    coverImage: row.cover_image || undefined,
    author: row.author,
    readingTimeMin: Number(row.reading_time_min || 1),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function logPageView(request, env, slug, refererOverride = '') {
  try {
    const ua = request.headers.get('User-Agent') || '';
    const country = request.headers.get('CF-IPCountry') || '';
    const referer = refererOverride || request.headers.get('Referer') || '';
    const { viewerType, botName } = detectBot(ua);
    const now = new Date().toISOString();

    await env.DB.prepare(
      `INSERT INTO page_views (slug, viewer_type, bot_name, user_agent, country, referer, viewed_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)`
    )
      .bind(slug, viewerType, botName, ua.slice(0, 300), country, referer.slice(0, 300), now)
      .run();
  } catch {
    // Jangan gagalkan respons utama jika pencatatan analitik gagal
  }
}

async function ensureSiteConfigTable(env) {
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS site_config (
       id TEXT PRIMARY KEY,
       config_json TEXT NOT NULL,
       updated_at TEXT NOT NULL
     )`
  ).run();
}

function sanitizeBannerRotatorPayload(raw) {
  if (!raw || typeof raw !== 'object') return undefined;
  const str = (val, maxLen) => String(val ?? '').slice(0, maxLen);
  const safeHex = (val, fallback) => {
    const s = str(val, 16).trim();
    return /^#[0-9a-fA-F]{3,8}$/.test(s) ? s.toLowerCase() : fallback;
  };
  const safeUrl = (val) => {
    const s = str(val, 600).trim();
    if (!s) return '';
    return /^(https?:\/\/|\/)/i.test(s) ? s : '';
  };

  const rawSlots = Array.isArray(raw.slots) ? raw.slots.slice(0, 10) : [];
  const slots = rawSlots.map((slot, idx) => {
    const s = slot && typeof slot === 'object' ? slot : {};
    const numSec = Number(s.autoHideSeconds);
    const autoHideSeconds = Number.isFinite(numSec)
      ? Math.max(2, Math.min(120, Math.round(numSec)))
      : 10;
    const secondaryAction =
      s.secondaryBtnAction === 'dismiss' ||
      s.secondaryBtnAction === 'next-slot' ||
      s.secondaryBtnAction === 'open-url'
        ? s.secondaryBtnAction
        : 'dismiss';
    const primaryAction =
      s.primaryBtnAction === 'dismiss' ||
      s.primaryBtnAction === 'next-slot' ||
      s.primaryBtnAction === 'open-url'
        ? s.primaryBtnAction
        : 'dismiss';
    const reappearRule =
      s.reappearRule === 'every-visit' ||
      s.reappearRule === 'once-per-session' ||
      s.reappearRule === 'once-per-day'
        ? s.reappearRule
        : 'every-visit';

    return {
      id: Number(s.id) >= 1 && Number(s.id) <= 10 ? Math.round(Number(s.id)) : idx + 1,
      enabled: Boolean(s.enabled),
      label: str(s.label, 80),
      bgColor: safeHex(s.bgColor, '#ffffff'),
      accentColor: safeHex(s.accentColor, '#0f172a'),
      message: str(s.message, 500),
      linkLabel: str(s.linkLabel, 80),
      linkUrl: safeUrl(s.linkUrl),
      linkNewTab: Boolean(s.linkNewTab),
      secondaryBtnLabel: str(s.secondaryBtnLabel, 60),
      secondaryBtnAction: secondaryAction,
      secondaryBtnUrl: safeUrl(s.secondaryBtnUrl),
      primaryBtnLabel: str(s.primaryBtnLabel, 60),
      primaryBtnAction: primaryAction,
      primaryBtnUrl: safeUrl(s.primaryBtnUrl),
      dismissMode: s.dismissMode === 'click-only' ? 'click-only' : 'auto-disappear',
      autoHideSeconds,
      reappearRule,
    };
  });

  return {
    enabled: Boolean(raw.enabled),
    rotationOrder: raw.rotationOrder === 'random' ? 'random' : 'sequential',
    afterDisappear: raw.afterDisappear === 'rotate-next' ? 'rotate-next' : 'stay-hidden',
    slots,
  };
}

function sanitizeSiteConfigPayload(raw, existing = {}) {
  const prevSite = existing && typeof existing.site === 'object' && existing.site ? existing.site : {};
  const prevAdsense =
    existing && typeof existing.adsense === 'object' && existing.adsense ? existing.adsense : {};

  const srcSite = raw && typeof raw.site === 'object' && raw.site ? raw.site : {};
  const srcAdsense = raw && typeof raw.adsense === 'object' && raw.adsense ? raw.adsense : {};

  const str = (val, maxLen) => String(val ?? '').slice(0, maxLen);

  const site = { ...prevSite };
  if ('title' in srcSite) site.title = str(srcSite.title, 160);
  if ('logoText' in srcSite) site.logoText = str(srcSite.logoText, 120);
  if ('heroTitle' in srcSite) site.heroTitle = str(srcSite.heroTitle, 220);
  if ('description' in srcSite) site.description = str(srcSite.description, 500);
  if ('author' in srcSite) site.author = str(srcSite.author, 120);
  if ('baseUrl' in srcSite) site.baseUrl = str(srcSite.baseUrl, 300).trim().replace(/\/+$/, '');
  if ('language' in srcSite) site.language = srcSite.language === 'en-US' ? 'en-US' : 'id-ID';
  if ('palette' in srcSite) site.palette = str(srcSite.palette, 64);
  if ('paletteMode' in srcSite) site.paletteMode = srcSite.paletteMode === 'dark' ? 'dark' : 'light';
  if ('logoStyle' in srcSite) site.logoStyle = str(srcSite.logoStyle, 64);
  if ('logoFont' in srcSite) site.logoFont = str(srcSite.logoFont, 40);
  if ('logoSlogan' in srcSite) site.logoSlogan = str(srcSite.logoSlogan, 160);
  if ('logoSloganLayout' in srcSite) site.logoSloganLayout = str(srcSite.logoSloganLayout, 40);
  if ('logoSloganFont' in srcSite) site.logoSloganFont = str(srcSite.logoSloganFont, 40);
  if ('logoWordmarkMode' in srcSite) site.logoWordmarkMode = str(srcSite.logoWordmarkMode, 40);
  if ('showHeroKicker' in srcSite) site.showHeroKicker = Boolean(srcSite.showHeroKicker);
  if ('heroKicker' in srcSite) site.heroKicker = str(srcSite.heroKicker, 240);
  if ('heroStyle' in srcSite) site.heroStyle = str(srcSite.heroStyle, 64);
  if ('heroFont' in srcSite) site.heroFont = str(srcSite.heroFont, 40);
  if ('heroHighlight' in srcSite) site.heroHighlight = str(srcSite.heroHighlight, 120);
  if ('heroAccentOverride' in srcSite) {
    const rawHex = str(srcSite.heroAccentOverride, 16).trim();
    site.heroAccentOverride = /^#[0-9a-fA-F]{3,6}$/.test(rawHex) ? rawHex.toLowerCase() : '';
  }
  if ('heroBgImageUrl' in srcSite) {
    const rawImg = str(srcSite.heroBgImageUrl, 1200).trim();
    site.heroBgImageUrl =
      rawImg && /^(https?:\/\/|\/)/i.test(rawImg) ? rawImg : '';
  }
  if ('notesPerPage' in srcSite) {
    const n = Number(srcSite.notesPerPage);
    site.notesPerPage = Number.isFinite(n) && n >= 2 && n <= 50 ? Math.round(n) : 5;
  }
  if ('footerCopyright' in srcSite) site.footerCopyright = str(srcSite.footerCopyright, 160);
  if ('footerWhatsapp' in srcSite) site.footerWhatsapp = str(srcSite.footerWhatsapp, 40);
  if ('bannerRotator' in srcSite) {
    const cleanRotator = sanitizeBannerRotatorPayload(srcSite.bannerRotator);
    if (cleanRotator) site.bannerRotator = cleanRotator;
  }

  const adsense = { ...prevAdsense };
  if ('publisherId' in srcAdsense) adsense.publisherId = str(srcAdsense.publisherId, 64).trim();
  if ('enableVerificationScript' in srcAdsense) {
    adsense.enableVerificationScript = Boolean(srcAdsense.enableVerificationScript);
  }
  if ('enableCookieNotice' in srcAdsense) {
    adsense.enableCookieNotice = Boolean(srcAdsense.enableCookieNotice);
  }
  if ('contactEmail' in srcAdsense) adsense.contactEmail = str(srcAdsense.contactEmail, 160);
  if ('contactPhone' in srcAdsense) adsense.contactPhone = str(srcAdsense.contactPhone, 40);
  if ('location' in srcAdsense) adsense.location = str(srcAdsense.location, 160);
  if ('legalEntityName' in srcAdsense) adsense.legalEntityName = str(srcAdsense.legalEntityName, 160);
  if ('aboutBio' in srcAdsense) adsense.aboutBio = str(srcAdsense.aboutBio, 4000);
  if ('contactNote' in srcAdsense) adsense.contactNote = str(srcAdsense.contactNote, 2000);
  if ('customPrivacyExtra' in srcAdsense) {
    adsense.customPrivacyExtra = str(srcAdsense.customPrivacyExtra, 4000);
  }
  if ('lastUpdated' in srcAdsense) adsense.lastUpdated = str(srcAdsense.lastUpdated, 32);

  return { site, adsense };
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      if (!isOriginAllowed(request, env)) {
        return new Response(null, { status: 403 });
      }
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    if (path.startsWith('/api/') && !isOriginAllowed(request, env)) {
      return jsonResponse({ error: 'Origin tidak diizinkan.' }, 403, request, env);
    }

    // 1. Health Check
    if (path === '/api/health' && request.method === 'GET') {
      return jsonResponse({ ok: true, mode: 'cloudflare-d1' }, 200, request, env);
    }

    // 2. Verifikasi Secret Editor Room (Dilindungi Rate Limit & Lockout IP)
    if (path === '/api/auth/verify' && request.method === 'POST') {
      const ipHash = await getHashedClientIp(request, env);
      const lockedSeconds = await checkAuthLockout(ipHash, env);
      if (lockedSeconds > 0) {
        return jsonResponse(
          {
            ok: false,
            error: `Terlalu banyak percobaan login gagal. Coba lagi dalam ${lockedSeconds} detik.`,
          },
          429,
          request,
          env,
          { 'Retry-After': String(lockedSeconds), 'Cache-Control': 'no-store' }
        );
      }

      const ok = await isAuthorized(request, env);
      if (!ok) {
        await recordAuthFailure(ipHash, env);
        return jsonResponse(
          { ok: false, error: 'Token atau password Editor Room salah.' },
          401,
          request,
          env,
          { 'Cache-Control': 'no-store' }
        );
      }

      await clearAuthFailures(ipHash, env);
      return jsonResponse({ ok: true }, 200, request, env, { 'Cache-Control': 'no-store' });
    }

    // 3. List Catatan
    if (path === '/api/notes' && request.method === 'GET') {
      const wantDrafts = url.searchParams.get('includeDrafts') === '1';
      let authorized = false;
      if (wantDrafts) {
        const ipHash = await getHashedClientIp(request, env);
        const lockedSeconds = await checkAuthLockout(ipHash, env);
        if (lockedSeconds > 0) {
          return jsonResponse(
            { error: `Akses dibatasi sementara (${lockedSeconds} detik).` },
            429,
            request,
            env,
            { 'Retry-After': String(lockedSeconds) }
          );
        }
        authorized = await isAuthorized(request, env);
        if (!authorized && request.headers.get('Authorization')) {
          await recordAuthFailure(ipHash, env);
        }
      }

      const stmt = authorized
        ? env.DB.prepare('SELECT * FROM notes ORDER BY updated_at DESC')
        : env.DB.prepare("SELECT * FROM notes WHERE status = 'published' ORDER BY updated_at DESC");

      const { results } = await stmt.all();
      return jsonResponse({ notes: (results || []).map(mapRowToNote) }, 200, request, env);
    }

    // 4. Detail Catatan berdasarkan Slug
    if (path.startsWith('/api/notes/') && request.method === 'GET') {
      const slug = decodeURIComponent(path.replace('/api/notes/', '')).trim().toLowerCase();
      if (!isValidSlug(slug)) {
        return jsonResponse({ error: 'Slug tidak valid.' }, 400, request, env);
      }

      const row = await env.DB.prepare('SELECT * FROM notes WHERE slug = ?1 LIMIT 1')
        .bind(slug)
        .first();

      if (!row) {
        return jsonResponse({ error: 'Catatan tidak ditemukan.' }, 404, request, env);
      }

      if (row.status === 'draft') {
        const authorized = await isAuthorized(request, env);
        if (!authorized) {
          return jsonResponse({ error: 'Catatan tidak ditemukan.' }, 404, request, env);
        }
      } else {
        const ipHash = await getHashedClientIp(request, env);
        if (!isPublicWriteFlood(ipHash)) {
          await logPageView(request, env, slug);
        }
      }

      return jsonResponse({ note: mapRowToNote(row) }, 200, request, env);
    }

    // 5. Simpan / Update Catatan (Editor Room Only)
    if (path === '/api/notes' && request.method === 'POST') {
      const ipHash = await getHashedClientIp(request, env);
      const lockedSeconds = await checkAuthLockout(ipHash, env);
      if (lockedSeconds > 0) {
        return jsonResponse(
          { error: `Terlalu banyak percobaan autentikasi gagal. Tunggu ${lockedSeconds} detik.` },
          429,
          request,
          env,
          { 'Retry-After': String(lockedSeconds) }
        );
      }
      if (!(await isAuthorized(request, env))) {
        await recordAuthFailure(ipHash, env);
        return jsonResponse({ error: 'Unauthorized' }, 401, request, env);
      }

      let body;
      try {
        body = await readJsonWithLimit(request, MAX_NOTE_PAYLOAD_BYTES);
      } catch (err) {
        if (err && err.message === 'PAYLOAD_TOO_LARGE') {
          return jsonResponse({ error: 'Payload catatan terlalu besar.' }, 413, request, env);
        }
        return jsonResponse({ error: 'Format JSON tidak valid.' }, 400, request, env);
      }

      const slug = String(body.slug || '').trim().toLowerCase();
      const title = String(body.title || '').trim();
      const contentMd = String(body.contentMd || '');

      if (!slug || !isValidSlug(slug) || !title || !contentMd) {
        return jsonResponse({ error: 'Slug valid, judul, dan konten wajib diisi.' }, 400, request, env);
      }

      const now = new Date().toISOString();
      const status = body.status === 'draft' ? 'draft' : 'published';
      const tagsJson = JSON.stringify(Array.isArray(body.tags) ? body.tags : []);
      const lockedCount = Number(body.lockedCount || 0);
      const hasLocked = lockedCount > 0 ? 1 : 0;

      await env.DB.prepare(
        `INSERT INTO notes (
           id, slug, title, summary, content_md, tags_json, status,
           has_locked_blocks, locked_count, cover_image, author, reading_time_min,
           created_at, updated_at
         ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)
         ON CONFLICT(slug) DO UPDATE SET
           title = excluded.title,
           summary = excluded.summary,
           content_md = excluded.content_md,
           tags_json = excluded.tags_json,
           status = excluded.status,
           has_locked_blocks = excluded.has_locked_blocks,
           locked_count = excluded.locked_count,
           cover_image = excluded.cover_image,
           author = excluded.author,
           reading_time_min = excluded.reading_time_min,
           updated_at = excluded.updated_at`
      )
        .bind(
          String(body.id || slug),
          slug,
          title,
          String(body.summary || ''),
          contentMd,
          tagsJson,
          status,
          hasLocked,
          lockedCount,
          body.coverImage ? String(body.coverImage) : null,
          String(body.author || 'Developer Owner'),
          Number(body.readingTimeMin || 1),
          String(body.createdAt || now),
          now
        )
        .run();

      const saved = await env.DB.prepare('SELECT * FROM notes WHERE slug = ?1 LIMIT 1')
        .bind(slug)
        .first();
      return jsonResponse({ note: mapRowToNote(saved) }, 200, request, env);
    }

    // 6. Hapus Catatan (Editor Room Only)
    if (path.startsWith('/api/notes/') && request.method === 'DELETE') {
      const ipHash = await getHashedClientIp(request, env);
      const lockedSeconds = await checkAuthLockout(ipHash, env);
      if (lockedSeconds > 0) {
        return jsonResponse(
          { error: `Akses dibatasi sementara (${lockedSeconds} detik).` },
          429,
          request,
          env,
          { 'Retry-After': String(lockedSeconds) }
        );
      }
      if (!(await isAuthorized(request, env))) {
        await recordAuthFailure(ipHash, env);
        return jsonResponse({ error: 'Unauthorized' }, 401, request, env);
      }
      const slug = decodeURIComponent(path.replace('/api/notes/', '')).trim().toLowerCase();
      if (!isValidSlug(slug)) {
        return jsonResponse({ error: 'Slug tidak valid.' }, 400, request, env);
      }
      await env.DB.prepare('DELETE FROM notes WHERE slug = ?1').bind(slug).run();
      return jsonResponse({ ok: true }, 200, request, env);
    }

    // 7. Upload Gambar WebP Base64 ke D1 (Editor Room Only)
    if (path === '/api/images' && request.method === 'POST') {
      const ipHash = await getHashedClientIp(request, env);
      const lockedSeconds = await checkAuthLockout(ipHash, env);
      if (lockedSeconds > 0) {
        return jsonResponse(
          { error: `Akses dibatasi sementara (${lockedSeconds} detik).` },
          429,
          request,
          env,
          { 'Retry-After': String(lockedSeconds) }
        );
      }
      if (!(await isAuthorized(request, env))) {
        await recordAuthFailure(ipHash, env);
        return jsonResponse({ error: 'Unauthorized' }, 401, request, env);
      }

      let body;
      try {
        body = await readJsonWithLimit(request, MAX_NOTE_PAYLOAD_BYTES);
      } catch (err) {
        if (err && err.message === 'PAYLOAD_TOO_LARGE') {
          return jsonResponse({ error: 'Ukuran payload gambar melebihi batas.' }, 413, request, env);
        }
        return jsonResponse({ error: 'Format JSON tidak valid.' }, 400, request, env);
      }

      const base64Data = String(body.base64Data || '').trim();
      const sizeBytes = Number(body.sizeBytes || 0);
      const mimeType = String(body.mimeType || 'image/webp');
      const filename = String(body.filename || `img-${Date.now()}.webp`);

      if (!base64Data) {
        return jsonResponse({ error: 'Data gambar kosong.' }, 400, request, env);
      }
      if (sizeBytes > MAX_IMAGE_BYTES) {
        return jsonResponse(
          { error: `Ukuran gambar melewati batas aman D1 (${Math.round(MAX_IMAGE_BYTES / 1024)} KB).` },
          413,
          request,
          env
        );
      }

      const id = `img-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      await env.DB.prepare(
        `INSERT INTO images (id, filename, mime_type, base64_data, size_bytes, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6)`
      )
        .bind(id, filename, mimeType, base64Data, sizeBytes, new Date().toISOString())
        .run();

      return jsonResponse({ id, url: `/api/images/${id}` }, 200, request, env);
    }

    // 8. Sajikan Gambar WebP dari D1
    if (path.startsWith('/api/images/') && request.method === 'GET') {
      const id = decodeURIComponent(path.replace('/api/images/', '')).trim();
      if (!/^[a-zA-Z0-9._-]+$/.test(id)) {
        return new Response('Invalid image id', { status: 400 });
      }
      const row = await env.DB.prepare(
        'SELECT mime_type, base64_data FROM images WHERE id = ?1 LIMIT 1'
      )
        .bind(id)
        .first();

      if (!row) {
        return new Response('Image not found', { status: 404 });
      }

      const bin = atob(row.base64_data);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) {
        bytes[i] = bin.charCodeAt(i);
      }

      return new Response(bytes, {
        status: 200,
        headers: {
          'Content-Type': row.mime_type || 'image/webp',
          'Cache-Control': 'public, max-age=31536000, immutable',
          ...corsHeaders(request, env),
        },
      });
    }

    // 9. Beacon Tracking View / Bot (Dilindungi Anti-Flood D1)
    if (path === '/api/track' && request.method === 'POST') {
      const ipHash = await getHashedClientIp(request, env);
      if (isPublicWriteFlood(ipHash)) {
        return jsonResponse({ ok: true, throttled: true }, 200, request, env);
      }

      const body = await readJsonWithLimit(request, MAX_SMALL_PAYLOAD_BYTES).catch(() => ({}));
      const slug = String(body.slug || '').trim().toLowerCase();
      if (slug && isValidSlug(slug)) {
        await logPageView(request, env, slug, String(body.referer || ''));
      }
      return jsonResponse({ ok: true }, 200, request, env);
    }

    // 10. Statistik Pengunjung & Crawler (Editor Room Only)
    if (path === '/api/stats' && request.method === 'GET') {
      const ipHash = await getHashedClientIp(request, env);
      const lockedSeconds = await checkAuthLockout(ipHash, env);
      if (lockedSeconds > 0) {
        return jsonResponse(
          { error: `Akses dibatasi sementara (${lockedSeconds} detik).` },
          429,
          request,
          env,
          { 'Retry-After': String(lockedSeconds), 'Cache-Control': 'no-store' }
        );
      }
      if (!(await isAuthorized(request, env))) {
        await recordAuthFailure(ipHash, env);
        return jsonResponse({ error: 'Unauthorized' }, 401, request, env, {
          'Cache-Control': 'no-store',
        });
      }

      const totals = await env.DB.prepare(
        `SELECT
           COUNT(*) AS totalViews,
           SUM(CASE WHEN viewer_type = 'human' THEN 1 ELSE 0 END) AS humanViews,
           SUM(CASE WHEN viewer_type = 'bot' THEN 1 ELSE 0 END) AS botViews
         FROM page_views`
      ).first();

      const crawlersRes = await env.DB.prepare(
        `SELECT bot_name AS botName, COUNT(*) AS count, MAX(viewed_at) AS lastSeen
         FROM page_views
         WHERE viewer_type = 'bot'
         GROUP BY bot_name
         ORDER BY count DESC`
      ).all();

      const topNotesRes = await env.DB.prepare(
        `SELECT
           v.slug AS slug,
           COALESCE(n.title, v.slug) AS title,
           COUNT(*) AS views,
           SUM(CASE WHEN v.viewer_type = 'human' THEN 1 ELSE 0 END) AS humanViews,
           SUM(CASE WHEN v.viewer_type = 'bot' THEN 1 ELSE 0 END) AS botViews
         FROM page_views v
         LEFT JOIN notes n ON n.slug = v.slug
         GROUP BY v.slug
         ORDER BY views DESC
         LIMIT 10`
      ).all();

      const recentRes = await env.DB.prepare(
        `SELECT slug, viewer_type AS viewerType, bot_name AS botName, viewed_at AS viewedAt
         FROM page_views
         ORDER BY viewed_at DESC
         LIMIT 20`
      ).all();

      return jsonResponse(
        {
          source: 'd1-live',
          totalViews: Number(totals?.totalViews || 0),
          humanViews: Number(totals?.humanViews || 0),
          botViews: Number(totals?.botViews || 0),
          crawlers: crawlersRes.results || [],
          topNotes: topNotesRes.results || [],
          recentLogs: recentRes.results || [],
        },
        200,
        request,
        env
      );
    }

    // 11. Dinamis sitemap.xml & robots.txt dari D1
    if (path === '/sitemap.xml' && request.method === 'GET') {
      const base = (env.SITE_BASE_URL || url.origin).replace(/\/+$/, '');
      const { results } = await env.DB.prepare(
        "SELECT slug, updated_at FROM notes WHERE status = 'published' ORDER BY updated_at DESC"
      ).all();

      const today = new Date().toISOString().split('T')[0];
      const staticViews = ['tags', 'about', 'privacy', 'terms', 'disclaimer', 'contact', 'guide', 'seo'];
      const entries = [
        `  <url><loc>${base}/</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>1.0</priority></url>`,
        ...staticViews.map(
          (v) =>
            `  <url><loc>${base}/${v}</loc><lastmod>${today}</lastmod><changefreq>${v === 'tags' || v === 'seo' ? 'weekly' : 'monthly'}</changefreq><priority>${v === 'tags' ? '0.7' : '0.6'}</priority></url>`
        ),
        ...(results || []).map((r) => {
          const lastmod = String(r.updated_at || today).split('T')[0];
          const loc = `${base}/note/${encodeURIComponent(r.slug)}`;
          return `  <url><loc>${loc}</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`;
        }),
      ];

      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>\n`;
      return new Response(xml, {
        status: 200,
        headers: { 'Content-Type': 'application/xml; charset=utf-8' },
      });
    }

    if (path === '/robots.txt' && request.method === 'GET') {
      const base = (env.SITE_BASE_URL || url.origin).replace(/\/+$/, '');
      const txt = `User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: ${base}/sitemap.xml\n`;
      return new Response(txt, {
        status: 200,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }

    // 12. Konfigurasi Situs Publik (GET publik, POST Editor Room Only)
    if (path === '/api/config' && request.method === 'GET') {
      try {
        await ensureSiteConfigTable(env);
        const row = await env.DB.prepare(
          'SELECT config_json, updated_at FROM site_config WHERE id = ?1 LIMIT 1'
        )
          .bind('default')
          .first();

        if (!row) {
          return jsonResponse({ config: null, updatedAt: null }, 200, request, env, {
            'Cache-Control': 'no-store',
          });
        }

        let parsed = null;
        try {
          parsed = JSON.parse(row.config_json);
        } catch {
          parsed = null;
        }
        return jsonResponse(
          { config: parsed, updatedAt: row.updated_at || null },
          200,
          request,
          env,
          { 'Cache-Control': 'no-store' }
        );
      } catch {
        return jsonResponse({ config: null, updatedAt: null }, 200, request, env, {
          'Cache-Control': 'no-store',
        });
      }
    }

    if (path === '/api/config' && request.method === 'POST') {
      const ipHash = await getHashedClientIp(request, env);
      const lockedSeconds = await checkAuthLockout(ipHash, env);
      if (lockedSeconds > 0) {
        return jsonResponse(
          { error: `Akses dibatasi sementara (${lockedSeconds} detik).` },
          429,
          request,
          env,
          { 'Retry-After': String(lockedSeconds), 'Cache-Control': 'no-store' }
        );
      }
      if (!(await isAuthorized(request, env))) {
        await recordAuthFailure(ipHash, env);
        return jsonResponse({ error: 'Unauthorized' }, 401, request, env, {
          'Cache-Control': 'no-store',
        });
      }

      let body;
      try {
        body = await readJsonWithLimit(request, MAX_CONFIG_PAYLOAD_BYTES);
      } catch (err) {
        if (err && err.message === 'PAYLOAD_TOO_LARGE') {
          return jsonResponse({ error: 'Payload konfigurasi terlalu besar.' }, 413, request, env);
        }
        return jsonResponse({ error: 'Format JSON tidak valid.' }, 400, request, env);
      }

      await ensureSiteConfigTable(env);
      const existingRow = await env.DB.prepare(
        'SELECT config_json FROM site_config WHERE id = ?1 LIMIT 1'
      )
        .bind('default')
        .first();
      let existingObj = {};
      if (existingRow && existingRow.config_json) {
        try {
          existingObj = JSON.parse(existingRow.config_json) || {};
        } catch {
          existingObj = {};
        }
      }

      const cleanConfig = sanitizeSiteConfigPayload(body, existingObj);
      const now = new Date().toISOString();

      await env.DB.prepare(
        `INSERT INTO site_config (id, config_json, updated_at)
         VALUES (?1, ?2, ?3)
         ON CONFLICT(id) DO UPDATE SET
           config_json = excluded.config_json,
           updated_at = excluded.updated_at`
      )
        .bind('default', JSON.stringify(cleanConfig), now)
        .run();

      return jsonResponse({ ok: true, config: cleanConfig, updatedAt: now }, 200, request, env, {
        'Cache-Control': 'no-store',
      });
    }

    // 13. Dinamis ads.txt untuk verifikasi Google AdSense
    if (path === '/ads.txt' && request.method === 'GET') {
      let rawPub = String(env.ADSENSE_PUBLISHER_ID || '').trim().toLowerCase();
      if (!rawPub) {
        try {
          const row = await env.DB.prepare(
            'SELECT config_json FROM site_config WHERE id = ?1 LIMIT 1'
          )
            .bind('default')
            .first();
          if (row && row.config_json) {
            const parsed = JSON.parse(row.config_json);
            rawPub = String(parsed?.adsense?.publisherId || '').trim().toLowerCase();
          }
        } catch {
          // Abaikan jika tabel belum ada
        }
      }
      const m = rawPub.match(/^(?:ca-)?pub-(\d{10,20})$/);
      const body = m
        ? `google.com, pub-${m[1]}, DIRECT, f08c47fec0942fa0\n`
        : `# Setel env.ADSENSE_PUBLISHER_ID pada Worker atau kelola public/ads.txt di frontend.\n`;
      return new Response(body, {
        status: 200,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }

    return jsonResponse({ error: 'Endpoint tidak ditemukan.' }, 404, request, env);
  },
};
