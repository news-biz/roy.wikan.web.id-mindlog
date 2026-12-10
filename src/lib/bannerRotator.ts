import type {
  BannerRotatorAfterDisappear,
  BannerRotatorButtonAction,
  BannerRotatorConfig,
  BannerRotatorDismissMode,
  BannerRotatorOrder,
  BannerRotatorReappearRule,
  BannerRotatorSlot,
  ThemePaletteId,
} from '../types/note';
import {
  generateHarmonizedHeroPalette,
  getContrastRatio,
  normalizeHexColor,
} from './heroThemes';

export const BANNER_ROTATOR_SLOT_COUNT = 10;
export const BANNER_ROTATOR_POINTER_KEY = 'mindlog_banner_rotator_ptr_v1';
export const BANNER_ROTATOR_SESSION_KEY = 'mindlog_banner_rotator_session_v1';
export const BANNER_ROTATOR_DAILY_KEY = 'mindlog_banner_rotator_daily_v1';

export interface BannerBaseColorPreset {
  id: string;
  labelId: string;
  labelEn: string;
  bgHex: string;
  accentHex: string;
}

export const BANNER_BASE_COLOR_PRESETS: BannerBaseColorPreset[] = [
  {
    id: 'crisp-white',
    labelId: 'Putih Bersih',
    labelEn: 'Crisp White',
    bgHex: '#ffffff',
    accentHex: '#0f172a',
  },
  {
    id: 'midnight-slate',
    labelId: 'Slate Gelap',
    labelEn: 'Midnight Slate',
    bgHex: '#0f172a',
    accentHex: '#2563eb',
  },
  {
    id: 'cobalt-navy',
    labelId: 'Biru Navy',
    labelEn: 'Cobalt Navy',
    bgHex: '#172554',
    accentHex: '#38bdf8',
  },
  {
    id: 'emerald-forest',
    labelId: 'Hijau Zamrud',
    labelEn: 'Forest Emerald',
    bgHex: '#064e3b',
    accentHex: '#10b981',
  },
  {
    id: 'warm-paper',
    labelId: 'Krem Editorial',
    labelEn: 'Warm Paper',
    bgHex: '#fdfbf7',
    accentHex: '#b45309',
  },
  {
    id: 'crimson-burgundy',
    labelId: 'Merah Anggur',
    labelEn: 'Deep Burgundy',
    bgHex: '#4c0519',
    accentHex: '#e11d48',
  },
  {
    id: 'obsidian-indigo',
    labelId: 'Indigo Malam',
    labelEn: 'Obsidian Indigo',
    bgHex: '#1e1b4b',
    accentHex: '#6366f1',
  },
  {
    id: 'terracotta-clay',
    labelId: 'Tembaga Hangat',
    labelEn: 'Warm Copper',
    bgHex: '#431407',
    accentHex: '#ea580c',
  },
  {
    id: 'soft-sky',
    labelId: 'Biru Langit Lembut',
    labelEn: 'Soft Sky',
    bgHex: '#f0f9ff',
    accentHex: '#0284c7',
  },
  {
    id: 'deep-teal',
    labelId: 'Teal Dalam',
    labelEn: 'Deep Teal',
    bgHex: '#134e4a',
    accentHex: '#14b8a6',
  },
];

function clampAutoHideSeconds(val: unknown): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return 10;
  return Math.max(2, Math.min(120, Math.round(num)));
}

function isValidOrder(val: unknown): val is BannerRotatorOrder {
  return val === 'sequential' || val === 'random';
}

function isValidAfterDisappear(val: unknown): val is BannerRotatorAfterDisappear {
  return val === 'stay-hidden' || val === 'rotate-next';
}

function isValidDismissMode(val: unknown): val is BannerRotatorDismissMode {
  return val === 'auto-disappear' || val === 'click-only';
}

function isValidButtonAction(val: unknown): val is BannerRotatorButtonAction {
  return val === 'dismiss' || val === 'next-slot' || val === 'open-url';
}

function isValidReappearRule(val: unknown): val is BannerRotatorReappearRule {
  return val === 'every-visit' || val === 'once-per-session' || val === 'once-per-day';
}

export function createDefaultBannerSlot(id: number, isEn = false): BannerRotatorSlot {
  const preset = BANNER_BASE_COLOR_PRESETS[(id - 1) % BANNER_BASE_COLOR_PRESETS.length];

  if (id === 1) {
    return {
      id,
      enabled: true,
      label: isEn ? 'Featured Update' : 'Info Utama',
      bgColor: preset.bgHex,
      accentColor: preset.accentHex,
      message: isEn
        ? 'Explore curated engineering essays, architecture logs, and practical guides.'
        : 'Jelajahi catatan arsitektur, eksperimen kode, dan panduan praktis terbaru.',
      linkLabel: isEn ? 'Browse Tag Archive' : 'Lihat Arsip Tag',
      linkUrl: '/tags',
      linkNewTab: false,
      secondaryBtnLabel: isEn ? 'Next Banner' : 'Banner Berikutnya',
      secondaryBtnAction: 'next-slot',
      secondaryBtnUrl: '',
      primaryBtnLabel: isEn ? 'Got It' : 'Mengerti',
      primaryBtnAction: 'dismiss',
      primaryBtnUrl: '',
      dismissMode: 'click-only',
      autoHideSeconds: 10,
      reappearRule: 'every-visit',
    };
  }

  if (id === 2) {
    return {
      id,
      enabled: true,
      label: isEn ? 'Contact & Collab' : 'Kontak & Diskusi',
      bgColor: preset.bgHex,
      accentColor: preset.accentHex,
      message: isEn
        ? 'Have a question or project collaboration idea? Reach out directly anytime.'
        : 'Punya pertanyaan teknis atau ide kolaborasi? Hubungi kami kapan saja.',
      linkLabel: isEn ? 'Open Contact Page' : 'Buka Halaman Kontak',
      linkUrl: '/contact',
      linkNewTab: false,
      secondaryBtnLabel: isEn ? 'Dismiss' : 'Tutup',
      secondaryBtnAction: 'dismiss',
      secondaryBtnUrl: '',
      primaryBtnLabel: isEn ? 'Contact Us' : 'Hubungi Kami',
      primaryBtnAction: 'open-url',
      primaryBtnUrl: '/contact',
      dismissMode: 'auto-disappear',
      autoHideSeconds: 12,
      reappearRule: 'every-visit',
    };
  }

  if (id === 3) {
    return {
      id,
      enabled: true,
      label: isEn ? 'About This Journal' : 'Tentang Penulis',
      bgColor: preset.bgHex,
      accentColor: preset.accentHex,
      message: isEn
        ? 'Read how these encrypted notes and public insights are organized for quick reference.'
        : 'Pelajari bagaimana catatan privat terenkripsi dan artikel publik dikelola di ruang ini.',
      linkLabel: isEn ? 'About Us' : 'Tentang Kami',
      linkUrl: '/about',
      linkNewTab: false,
      secondaryBtnLabel: isEn ? 'Skip' : 'Lewati',
      secondaryBtnAction: 'next-slot',
      secondaryBtnUrl: '',
      primaryBtnLabel: isEn ? 'OK' : 'Oke',
      primaryBtnAction: 'dismiss',
      primaryBtnUrl: '',
      dismissMode: 'auto-disappear',
      autoHideSeconds: 8,
      reappearRule: 'every-visit',
    };
  }

  return {
    id,
    enabled: false,
    label: `Slot ${id}`,
    bgColor: preset.bgHex,
    accentColor: preset.accentHex,
    message: isEn
      ? `Announcement slot #${id} — customize your headline, link, and actions in Editor Room.`
      : `Pesan pengumuman slot #${id} — sesuaikan kalimat, link, dan tombolnya di Editor Room.`,
    linkLabel: '',
    linkUrl: '',
    linkNewTab: false,
    secondaryBtnLabel: isEn ? 'Later' : 'Nanti Saja',
    secondaryBtnAction: 'dismiss',
    secondaryBtnUrl: '',
    primaryBtnLabel: isEn ? 'Learn More' : 'Selengkapnya',
    primaryBtnAction: 'dismiss',
    primaryBtnUrl: '',
    dismissMode: id % 2 === 0 ? 'auto-disappear' : 'click-only',
    autoHideSeconds: 10,
    reappearRule: 'every-visit',
  };
}

export function createDefaultBannerRotatorConfig(isEn = false): BannerRotatorConfig {
  return {
    enabled: false,
    rotationOrder: 'sequential',
    afterDisappear: 'stay-hidden',
    slots: Array.from({ length: BANNER_ROTATOR_SLOT_COUNT }, (_, idx) =>
      createDefaultBannerSlot(idx + 1, isEn)
    ),
  };
}

export function normalizeBannerRotatorConfig(
  raw: Partial<BannerRotatorConfig> | undefined | null,
  isEn = false
): BannerRotatorConfig {
  const defaults = createDefaultBannerRotatorConfig(isEn);
  if (!raw || typeof raw !== 'object') {
    return defaults;
  }

  const rawSlots = Array.isArray(raw.slots) ? raw.slots : [];
  const slots: BannerRotatorSlot[] = defaults.slots.map((defSlot, index) => {
    const candidate =
      rawSlots.find((s) => s && Number(s.id) === defSlot.id) || rawSlots[index];
    if (!candidate || typeof candidate !== 'object') {
      return defSlot;
    }

    const bgColor = normalizeHexColor(candidate.bgColor) || defSlot.bgColor;
    const accentColor = normalizeHexColor(candidate.accentColor) || defSlot.accentColor;

    return {
      id: defSlot.id,
      enabled: typeof candidate.enabled === 'boolean' ? candidate.enabled : defSlot.enabled,
      label: typeof candidate.label === 'string' && candidate.label.trim()
        ? candidate.label
        : defSlot.label,
      bgColor,
      accentColor,
      message: typeof candidate.message === 'string' ? candidate.message : defSlot.message,
      linkLabel: typeof candidate.linkLabel === 'string' ? candidate.linkLabel : defSlot.linkLabel,
      linkUrl: typeof candidate.linkUrl === 'string' ? candidate.linkUrl : defSlot.linkUrl,
      linkNewTab:
        typeof candidate.linkNewTab === 'boolean' ? candidate.linkNewTab : defSlot.linkNewTab,
      secondaryBtnLabel:
        typeof candidate.secondaryBtnLabel === 'string'
          ? candidate.secondaryBtnLabel
          : defSlot.secondaryBtnLabel,
      secondaryBtnAction: isValidButtonAction(candidate.secondaryBtnAction)
        ? candidate.secondaryBtnAction
        : defSlot.secondaryBtnAction,
      secondaryBtnUrl:
        typeof candidate.secondaryBtnUrl === 'string'
          ? candidate.secondaryBtnUrl
          : defSlot.secondaryBtnUrl,
      primaryBtnLabel:
        typeof candidate.primaryBtnLabel === 'string'
          ? candidate.primaryBtnLabel
          : defSlot.primaryBtnLabel,
      primaryBtnAction: isValidButtonAction(candidate.primaryBtnAction)
        ? candidate.primaryBtnAction
        : defSlot.primaryBtnAction,
      primaryBtnUrl:
        typeof candidate.primaryBtnUrl === 'string'
          ? candidate.primaryBtnUrl
          : defSlot.primaryBtnUrl,
      dismissMode: isValidDismissMode(candidate.dismissMode)
        ? candidate.dismissMode
        : defSlot.dismissMode,
      autoHideSeconds: clampAutoHideSeconds(candidate.autoHideSeconds ?? defSlot.autoHideSeconds),
      reappearRule: isValidReappearRule(candidate.reappearRule)
        ? candidate.reappearRule
        : defSlot.reappearRule,
    };
  });

  return {
    enabled: typeof raw.enabled === 'boolean' ? raw.enabled : defaults.enabled,
    rotationOrder: isValidOrder(raw.rotationOrder) ? raw.rotationOrder : defaults.rotationOrder,
    afterDisappear: isValidAfterDisappear(raw.afterDisappear)
      ? raw.afterDisappear
      : defaults.afterDisappear,
    slots,
  };
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export interface ComputedBannerTheme {
  bgHex: string;
  bgSurfaceRgba: string;
  isDarkBg: boolean;
  textColor: string;
  borderColor: string;
  linkColor: string;
  primaryBtnBg: string;
  primaryBtnText: string;
  secondaryBtnBorder: string;
  secondaryBtnText: string;
  secondaryBtnBg: string;
  contrastRatio: number;
}

export function computeBannerSlotTheme(
  slot: Pick<BannerRotatorSlot, 'bgColor' | 'accentColor'>,
  isDarkSite: boolean,
  paletteId: ThemePaletteId,
  heroAccentOverride?: string
): ComputedBannerTheme {
  const fallbackBg = isDarkSite ? '#0f172a' : '#ffffff';
  const bgHex = normalizeHexColor(slot.bgColor) || fallbackBg;

  const darkTextRatio = getContrastRatio('#0f172a', bgHex);
  const lightTextRatio = getContrastRatio('#f8fafc', bgHex);
  const isDarkBg = lightTextRatio >= darkTextRatio;

  // Match CookieConsentBanner subtle body text contrast while keeping >= 4.5:1 AA
  const textColor = isDarkBg ? '#e2e8f0' : '#475569';
  const safeTextRatio = Number(getContrastRatio(textColor, bgHex).toFixed(1));
  const resolvedTextColor =
    safeTextRatio >= 4.6 ? textColor : isDarkBg ? '#f8fafc' : '#0f172a';
  const contrastRatio = Number(getContrastRatio(resolvedTextColor, bgHex).toFixed(1));

  const harmonized = generateHarmonizedHeroPalette(
    paletteId,
    isDarkBg ? 'dark' : 'light',
    heroAccentOverride
  );
  const requestedAccent = normalizeHexColor(slot.accentColor) || harmonized.primary;

  // Pick a contrast-safe inline link color against bgHex
  const requestedAccentContrast = getContrastRatio(requestedAccent, bgHex);
  const linkColor =
    requestedAccentContrast >= 4.5
      ? requestedAccent
      : isDarkBg
      ? harmonized.darkSurfaceAccent
      : harmonized.primaryText;

  // Pick primary button background & contrast-safe ink
  let primaryBtnBg = requestedAccent;
  if (getContrastRatio(primaryBtnBg, bgHex) < 1.35) {
    primaryBtnBg = isDarkBg ? '#3b82f6' : '#0f172a';
  }
  const whiteBtnRatio = getContrastRatio('#ffffff', primaryBtnBg);
  const darkBtnRatio = getContrastRatio('#0f172a', primaryBtnBg);
  const primaryBtnText = whiteBtnRatio >= darkBtnRatio ? '#ffffff' : '#0f172a';

  return {
    bgHex,
    bgSurfaceRgba: hexToRgba(bgHex, 0.96),
    isDarkBg,
    textColor: resolvedTextColor,
    borderColor: isDarkBg ? 'rgba(148, 163, 184, 0.28)' : 'rgba(148, 163, 184, 0.38)',
    linkColor,
    primaryBtnBg,
    primaryBtnText,
    secondaryBtnBorder: isDarkBg ? 'rgba(148, 163, 184, 0.35)' : 'rgba(148, 163, 184, 0.45)',
    secondaryBtnText: isDarkBg ? '#e2e8f0' : '#334155',
    secondaryBtnBg: isDarkBg ? 'rgba(255, 255, 255, 0.05)' : 'rgba(15, 23, 42, 0.03)',
    contrastRatio,
  };
}

export function isInternalAppRoutePath(rawUrl: string): boolean {
  const trimmed = (rawUrl || '').trim();
  return trimmed.startsWith('/') && !trimmed.startsWith('//');
}

export function normalizeBannerDestinationUrl(rawUrl: string): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';
  if (isInternalAppRoutePath(trimmed)) return trimmed;
  if (/^(https?:|mailto:|tel:)/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function isBannerSlotSuppressed(slot: BannerRotatorSlot): boolean {
  if (typeof window === 'undefined') return false;
  if (slot.reappearRule === 'every-visit') return false;

  if (slot.reappearRule === 'once-per-session') {
    try {
      const raw = window.sessionStorage.getItem(BANNER_ROTATOR_SESSION_KEY);
      if (!raw) return false;
      const map = JSON.parse(raw) as Record<string, boolean>;
      return Boolean(map[String(slot.id)]);
    } catch {
      return false;
    }
  }

  if (slot.reappearRule === 'once-per-day') {
    try {
      const raw = window.localStorage.getItem(BANNER_ROTATOR_DAILY_KEY);
      if (!raw) return false;
      const map = JSON.parse(raw) as Record<string, number>;
      const dismissedAt = Number(map[String(slot.id)] || 0);
      return dismissedAt > 0 && Date.now() - dismissedAt < 24 * 60 * 60 * 1000;
    } catch {
      return false;
    }
  }

  return false;
}

export function markBannerSlotDismissed(slot: BannerRotatorSlot): void {
  if (typeof window === 'undefined') return;
  if (slot.reappearRule === 'every-visit') return;

  if (slot.reappearRule === 'once-per-session') {
    try {
      const raw = window.sessionStorage.getItem(BANNER_ROTATOR_SESSION_KEY);
      const map = raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
      map[String(slot.id)] = true;
      window.sessionStorage.setItem(BANNER_ROTATOR_SESSION_KEY, JSON.stringify(map));
    } catch {
      // ignore
    }
  }

  if (slot.reappearRule === 'once-per-day') {
    try {
      const raw = window.localStorage.getItem(BANNER_ROTATOR_DAILY_KEY);
      const map = raw ? (JSON.parse(raw) as Record<string, number>) : {};
      map[String(slot.id)] = Date.now();
      window.localStorage.setItem(BANNER_ROTATOR_DAILY_KEY, JSON.stringify(map));
    } catch {
      // ignore
    }
  }
}

export function clearBannerRotatorCache(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(BANNER_ROTATOR_SESSION_KEY);
    window.localStorage.removeItem(BANNER_ROTATOR_DAILY_KEY);
    window.localStorage.removeItem(BANNER_ROTATOR_POINTER_KEY);
  } catch {
    // ignore
  }
}
