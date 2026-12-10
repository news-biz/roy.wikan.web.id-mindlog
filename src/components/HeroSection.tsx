import { ArrowRight, ArrowUpRight, BookOpen, Compass, MapPin, Sparkles } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import heroEditorialFallbackImg from '../assets/images/hero_editorial_backdrop_1796893890788.jpg';
import {
  generateHarmonizedHeroPalette,
  resolveHeroFontFamily,
  splitBoldDisplayLines,
  splitHeroHighlight,
} from '../lib/heroThemes';
import { isEnglishLang } from '../lib/i18n';
import type { HeroFontId, HeroStyleId, SiteLanguage, ThemePaletteId } from '../types/note';

export interface HeroRecentNoteSnippet {
  title: string;
  slug: string;
  tag?: string;
}

export interface HeroSectionProps {
  heroTitle: string;
  description: string;
  kickerText: string;
  showKicker: boolean;
  heroStyle: HeroStyleId;
  heroFont?: HeroFontId;
  heroHighlight?: string;
  heroAccentOverride?: string;
  heroBgImageUrl?: string;
  paletteId: ThemePaletteId;
  isDark: boolean;
  language: SiteLanguage;
  authorName?: string;
  popularTags?: string[];
  selectedTag?: string;
  onSelectTag?: (tag: string) => void;
  totalNotesCount?: number;
  recentNoteTitles?: HeroRecentNoteSnippet[];
  onOpenNote?: (slug: string) => void;
  onScrollToFeed?: () => void;
  searchSlot?: ReactNode;
  compactMobile?: boolean;
}

export function HeroSection({
  heroTitle,
  description,
  kickerText,
  showKicker,
  heroStyle,
  heroFont = 'auto',
  heroHighlight,
  heroAccentOverride,
  heroBgImageUrl,
  paletteId,
  isDark,
  language,
  authorName,
  popularTags = [],
  selectedTag = '',
  onSelectTag,
  totalNotesCount = 0,
  recentNoteTitles = [],
  onOpenNote,
  onScrollToFeed,
  searchSlot,
  compactMobile = false,
}: HeroSectionProps) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const en = isEnglishLang(language);

  useEffect(() => {
    setPhotoFailed(false);
  }, [heroBgImageUrl]);

  const cleanTitle =
    (heroTitle || '').trim() ||
    (en ? 'Developer Notes & Thinking Space' : 'Catatan Developer & Ruang Pikir');
  const cleanDesc = (description || '').trim();
  const cleanKicker = (kickerText || '').trim();
  const cleanAuthor = (authorName || '').trim() || 'Mind Log';
  const topTags = popularTags.slice(0, 4);

  const hp = generateHarmonizedHeroPalette(
    paletteId,
    isDark ? 'dark' : 'light',
    heroAccentOverride
  );
  const parts = splitHeroHighlight(cleanTitle, heroHighlight);
  const resolvedFont = resolveHeroFontFamily(heroFont, heroStyle);

  const baseTextPrimary = isDark ? 'text-white' : 'text-slate-900';
  const baseTextSecondary = isDark ? 'text-slate-300' : 'text-slate-600';
  const baseMuted = isDark ? 'text-slate-400' : 'text-slate-500';
  const baseBorder = isDark ? 'border-slate-800' : 'border-slate-200';

  const triggerFeedScroll = () => {
    if (onScrollToFeed) {
      onScrollToFeed();
    }
  };

  // 1. Editorial Serif + Boxed Keyword (Ref: Dual kicker, editorial serif + monospace boxed keyword, dark side note panel)
  if (heroStyle === 'editorial-serif-boxed') {
    const sideNotes =
      recentNoteTitles.length > 0
        ? recentNoteTitles.slice(0, 2)
        : [
            {
              title: en ? 'Architecture & Encrypted Blocks' : 'Arsitektur & Blok Terenkripsi',
              slug: '',
              tag: 'security',
            },
            {
              title: en ? 'SEO Indexing & Structured Notes' : 'Indeks SEO & Catatan Terstruktur',
              slug: '',
              tag: 'notes',
            },
          ];

    return (
      <section
        className={`relative overflow-hidden rounded-2xl border ${baseBorder} ${
          isDark ? 'bg-slate-950/60' : 'bg-white'
        } ${compactMobile ? 'p-5 mb-6' : 'p-6 sm:p-10 lg:p-12 mb-10'}`}
      >
        <div
          className={`grid ${
            compactMobile ? 'grid-cols-1 gap-5' : 'grid-cols-1 lg:grid-cols-12 gap-8 items-center'
          }`}
        >
          <div className={compactMobile ? '' : 'lg:col-span-7'}>
            {showKicker && cleanKicker && (
              <div className="inline-flex flex-wrap items-center gap-2 mb-5">
                <span
                  className="px-2.5 py-0.5 rounded-md text-[11px] font-bold tracking-wide"
                  style={{ backgroundColor: hp.primary, color: hp.onPrimaryText }}
                >
                  {cleanAuthor}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-md border text-[11px] font-medium ${baseBorder} ${baseMuted}`}
                >
                  {cleanKicker}
                </span>
              </div>
            )}

            <h1
              style={{ fontFamily: resolvedFont }}
              className={`${
                compactMobile
                  ? 'text-[1.75rem]'
                  : 'text-3xl sm:text-5xl lg:text-[3.35rem]'
              } font-bold tracking-[-0.025em] leading-[1.15] text-balance ${baseTextPrimary}`}
            >
              <span>{parts.before}</span>
              {parts.keyword && (
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    backgroundColor: hp.highlightBg,
                    borderColor: hp.highlightBorder,
                    color: hp.highlightText,
                  }}
                  className="inline-block rounded-xl px-3.5 py-0.5 mx-1 border-[1.5px] text-[0.82em] font-semibold tracking-tight align-baseline transition-colors"
                >
                  {parts.keyword}
                </span>
              )}
              <span>{parts.after}</span>
            </h1>

            {cleanDesc && (
              <p
                className={`mt-5 ${
                  compactMobile ? 'text-sm' : 'text-base sm:text-lg'
                } leading-relaxed max-w-xl ${baseTextSecondary}`}
              >
                {cleanDesc}
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-4">
              {onScrollToFeed && (
                <button
                  type="button"
                  onClick={triggerFeedScroll}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold transition-opacity hover:opacity-90"
                  style={{ backgroundColor: hp.primary, color: hp.onPrimaryText }}
                >
                  <span>{en ? 'Read Notes' : 'Baca Catatan'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
              {topTags.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {topTags.slice(0, 3).map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => onSelectTag?.(tag)}
                      className={`font-mono hover:underline ${
                        selectedTag === tag ? 'font-bold' : baseMuted
                      }`}
                      style={selectedTag === tag ? { color: hp.primaryText } : undefined}
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {!compactMobile && (
            <div
              className="hidden lg:flex lg:col-span-5 flex-col gap-3 rounded-2xl p-5 border border-slate-800/80 bg-[#0b1220] text-slate-100 shadow-sm"
              aria-label={en ? 'Recent entries preview' : 'Cuplikan catatan terbaru'}
            >
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 pb-2.5 border-b border-slate-800">
                <span>{en ? 'recent_entries.md' : 'catatan_terbaru.md'}</span>
                <span style={{ color: hp.darkSurfaceSecondary }}>
                  {totalNotesCount > 0
                    ? `${totalNotesCount} ${en ? 'posts' : 'artikel'}`
                    : 'Mind Log'}
                </span>
              </div>
              {sideNotes.map((item, idx) => {
                const clickable = Boolean(item.slug && onOpenNote);
                return (
                  <button
                    key={`${item.title}-${idx}`}
                    type="button"
                    disabled={!clickable}
                    onClick={() => item.slug && onOpenNote?.(item.slug)}
                    className={`w-full text-left rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 transition-colors ${
                      clickable ? 'hover:border-slate-600 cursor-pointer' : 'cursor-default'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span
                        className="text-[10px] font-mono font-semibold"
                        style={{ color: hp.darkSurfaceSecondary }}
                      >
                        {item.tag ? `#${item.tag}` : `0${idx + 1}`}
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-500" />
                    </div>
                    <p className="text-xs font-semibold text-white line-clamp-1">{item.title}</p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>
    );
  }

  // 2. Photo-Overlay Editorial (Ref: Full-bleed atmospheric photo, scrim, glass CTA, floating preview cards, bottom 2-col highlights)
  if (heroStyle === 'photo-overlay-editorial') {
    const resolvedSrc = (heroBgImageUrl || '').trim() || heroEditorialFallbackImg;
    const cardNotes =
      recentNoteTitles.length > 0
        ? recentNoteTitles.slice(0, 2)
        : [
            { title: cleanTitle, slug: '', tag: topTags[0] || 'journal' },
            {
              title: en ? 'Curated Personal Archive' : 'Arsip Tulisan Pilihan',
              slug: '',
              tag: topTags[1] || 'notes',
            },
          ];

    return (
      <section
        className={`relative overflow-hidden rounded-2xl border ${baseBorder} ${
          compactMobile ? 'mb-6 min-h-[280px]' : 'mb-10 min-h-[340px] sm:min-h-[400px]'
        } flex flex-col justify-between bg-[#0f172a]`}
      >
        {!photoFailed ? (
          <img
            src={resolvedSrc}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setPhotoFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background: hp.vividMeshBackdrop,
            }}
          />
        )}

        {/* Measured dark contrast scrim for legible left-top typography */}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(120deg, rgba(8, 12, 22, 0.9) 0%, rgba(10, 15, 28, 0.72) 55%, rgba(10, 15, 28, 0.34) 100%)',
          }}
        />

        <div
          className={`relative z-10 grid ${
            compactMobile
              ? 'grid-cols-1 gap-5 p-5'
              : 'grid-cols-1 lg:grid-cols-12 gap-6 items-end p-6 sm:p-10 lg:p-12'
          }`}
        >
          <div className={compactMobile ? '' : 'lg:col-span-7'}>
            {showKicker && cleanKicker && (
              <div
                className="inline-flex items-center gap-1.5 text-xs font-medium mb-3"
                style={{ color: hp.darkSurfaceSecondary }}
              >
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span>{cleanKicker}</span>
              </div>
            )}

            <h1
              style={{ fontFamily: resolvedFont }}
              className={`${
                compactMobile
                  ? 'text-2xl'
                  : 'text-3xl sm:text-4xl lg:text-[3rem]'
              } font-bold tracking-[-0.025em] text-white leading-[1.08] text-balance`}
            >
              {cleanTitle}
            </h1>

            {cleanDesc && (
              <p
                className={`mt-4 ${
                  compactMobile ? 'text-sm' : 'text-base sm:text-[1.05rem]'
                } text-slate-200 leading-relaxed max-w-xl`}
              >
                {cleanDesc}
              </p>
            )}

            {onScrollToFeed && (
              <div className="mt-6">
                <button
                  type="button"
                  onClick={triggerFeedScroll}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold text-white bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 transition-colors"
                >
                  <span>{en ? 'Explore Notes' : 'Jelajahi Catatan'}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {!compactMobile && (
              <div className="mt-8 pt-5 border-t border-white/15 grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg">
                <div className="flex items-start gap-2.5">
                  <span className="w-7 h-7 rounded-full border border-white/25 bg-white/10 flex items-center justify-center shrink-0 mt-0.5">
                    <BookOpen className="w-3.5 h-3.5 text-white" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-white">{cleanAuthor}</p>
                    <p className="text-[11px] text-slate-300 leading-snug">
                      {totalNotesCount > 0
                        ? en
                          ? `${totalNotesCount} published articles ready to read.`
                          : `${totalNotesCount} tulisan terbit siap dibaca.`
                        : en
                        ? 'Personal notes & structured writing archive.'
                        : 'Arsip catatan pribadi & tulisan terstruktur.'}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <span className="w-7 h-7 rounded-full border border-white/25 bg-white/10 flex items-center justify-center shrink-0 mt-0.5">
                    <Compass className="w-3.5 h-3.5 text-white" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-white">
                      {topTags.length > 0
                        ? topTags
                            .slice(0, 2)
                            .map((t) => `#${t}`)
                            .join(' · ')
                        : en
                        ? 'Curated Topics'
                        : 'Topik Pilihan'}
                    </p>
                    <p className="text-[11px] text-slate-300 leading-snug">
                      {en ? 'Readable in light or dark theme.' : 'Nyaman dibaca di mode terang maupun gelap.'}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {!compactMobile && (
            <div className="hidden lg:grid lg:col-span-5 grid-cols-2 gap-3">
              {cardNotes.map((item, i) => {
                const canClick = Boolean(item.slug && onOpenNote);
                return (
                  <button
                    key={`${item.title}-${i}`}
                    type="button"
                    disabled={!canClick}
                    onClick={() => item.slug && onOpenNote?.(item.slug)}
                    className={`group text-left rounded-xl border border-white/20 bg-slate-950/55 backdrop-blur-md p-4 min-h-[150px] flex flex-col justify-between transition-colors ${
                      canClick ? 'hover:bg-slate-950/75 cursor-pointer' : 'cursor-default'
                    }`}
                  >
                    <span
                      className="text-[10px] font-mono font-semibold uppercase tracking-wider"
                      style={{ color: hp.darkSurfaceSecondary }}
                    >
                      {item.tag ? `#${item.tag}` : en ? 'Featured' : 'Pilihan'}
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-white leading-snug line-clamp-3">
                        {item.title}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>
    );
  }

  // 3. Split Typography + Organic/Geometric Art (Ref: Uppercase tracked eyebrow, crisp left stacked type + CTA, painterly blob + hatch circle + rotated diamond + halftone dot matrix on open canvas)
  if (heroStyle === 'split-typography-art') {
    const hatchId = `ml-hatch-${paletteId}-${isDark ? 'd' : 'l'}`;
    const washGradId = `ml-wash-${paletteId}-${isDark ? 'd' : 'l'}`;
    const dotsId = `ml-dots-${paletteId}-${isDark ? 'd' : 'l'}`;

    return (
      <section
        className={`grid ${
          compactMobile
            ? 'grid-cols-1 gap-5 mb-6'
            : 'grid-cols-1 md:grid-cols-12 gap-6 lg:gap-10 items-center mb-10'
        }`}
      >
        <div className={`${compactMobile ? '' : 'md:col-span-6 py-2'} flex flex-col justify-center`}>
          {showKicker && cleanKicker && (
            <p
              className="text-[11px] font-bold uppercase tracking-[0.14em] mb-3.5"
              style={{ color: hp.primaryText }}
            >
              {cleanKicker}
            </p>
          )}
          <h1
            style={{ fontFamily: resolvedFont }}
            className={`${
              compactMobile
                ? 'text-2xl'
                : 'text-3xl sm:text-4xl lg:text-[3.1rem]'
            } font-bold tracking-[-0.03em] leading-[1.05] text-balance ${baseTextPrimary}`}
          >
            <span>{parts.before}</span>
            <span style={{ color: hp.primaryText }}>{parts.keyword}</span>
            <span>{parts.after}</span>
          </h1>
          {cleanDesc && (
            <p
              className={`mt-4 ${
                compactMobile ? 'text-sm' : 'text-base sm:text-lg'
              } leading-relaxed max-w-xl ${baseTextSecondary}`}
            >
              {cleanDesc}
            </p>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {onScrollToFeed && (
              <button
                type="button"
                onClick={triggerFeedScroll}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold transition-opacity hover:opacity-90"
                style={{ backgroundColor: hp.primary, color: hp.onPrimaryText }}
              >
                <span>{en ? "Let's Explore" : 'Jelajahi Tulisan'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
            <span className={`text-xs ${baseMuted}`}>
              {cleanAuthor}
              {totalNotesCount > 0
                ? ` · ${totalNotesCount} ${en ? 'articles' : 'catatan'}`
                : ''}
            </span>
          </div>
        </div>

        <div
          className={`${
            compactMobile ? 'min-h-[180px]' : 'md:col-span-6 min-h-[240px] sm:min-h-[290px]'
          } relative flex items-center justify-center overflow-visible`}
          aria-hidden="true"
        >
          <svg viewBox="0 0 420 300" className="w-full h-full max-h-[300px]" fill="none">
            <defs>
              <linearGradient id={washGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={hp.primary} stopOpacity={isDark ? '0.68' : '0.78'} />
                <stop offset="60%" stopColor={hp.secondary} stopOpacity={isDark ? '0.32' : '0.22'} />
                <stop offset="100%" stopColor={hp.primary} stopOpacity="0.06" />
              </linearGradient>
              <pattern
                id={hatchId}
                width="10"
                height="10"
                patternTransform="rotate(42 0 0)"
                patternUnits="userSpaceOnUse"
              >
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="10"
                  stroke={hp.secondary}
                  strokeWidth="4.2"
                  strokeOpacity={isDark ? '0.75' : '0.65'}
                />
              </pattern>
              <pattern id={dotsId} width="12" height="12" patternUnits="userSpaceOnUse">
                <circle cx="3" cy="3" r="1.8" fill={hp.primary} fillOpacity="0.58" />
              </pattern>
            </defs>

            {/* Halftone dot matrix corner */}
            <rect x="275" y="180" width="120" height="84" fill={`url(#${dotsId})`} />

            {/* Painterly organic cloud wash */}
            <path
              d="M92 146C74 114 96 76 138 68C164 62 184 36 226 30C274 24 316 44 338 78C360 112 372 152 344 186C314 224 258 228 212 214C162 200 112 180 92 146Z"
              fill={`url(#${washGradId})`}
            />

            {/* Diagonal hatch-striped circle */}
            <circle cx="176" cy="202" r="76" fill={`url(#${hatchId})`} />

            {/* Rotated translucent geometric diamond */}
            <rect
              x="252"
              y="72"
              width="58"
              height="58"
              rx="6"
              transform="rotate(42 252 72)"
              fill={hp.secondary}
              fillOpacity="0.48"
            />

            {/* Bold sweeping geometric ring arc */}
            <circle
              cx="326"
              cy="144"
              r="34"
              stroke={hp.primary}
              strokeWidth="10"
              strokeDasharray="135 90"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </section>
    );
  }

  // 4. High-Contrast Minimalist Dark Statement (Ref: Pure deep obsidian canvas, Urbanist 300 Light vs 800 ExtraBold cadence)
  if (heroStyle === 'minimalist-dark-statement') {
    return (
      <section
        className={`rounded-2xl border border-slate-800 bg-[#05070b] text-white ${
          compactMobile ? 'p-6 mb-6' : 'p-8 sm:p-12 lg:p-16 mb-10'
        }`}
      >
        <div className="max-w-3xl">
          {showKicker && cleanKicker && (
            <p
              className="text-xs font-medium tracking-wide mb-5"
              style={{ color: hp.darkSurfaceSecondary }}
            >
              {cleanKicker}
            </p>
          )}
          <h1
            style={{ fontFamily: resolvedFont }}
            className={`${
              compactMobile
                ? 'text-[1.75rem]'
                : 'text-3xl sm:text-5xl lg:text-[3.4rem]'
            } tracking-[-0.02em] leading-[1.08] text-balance text-slate-300`}
          >
            <span className="font-light">{parts.before}</span>
            <span className="font-extrabold text-white">{parts.keyword}</span>
            <span className="font-light">{parts.after}</span>
          </h1>
          {cleanDesc && (
            <p
              style={{ fontFamily: resolvedFont }}
              className={`mt-6 ${
                compactMobile ? 'text-sm' : 'text-base sm:text-lg'
              } font-light text-slate-400 leading-relaxed max-w-2xl`}
            >
              {cleanDesc}
            </p>
          )}
          <div className="mt-7 flex flex-wrap items-center gap-4 text-xs">
            <span className="font-semibold tracking-wide" style={{ color: hp.darkSurfaceSecondary }}>
              — {cleanAuthor}
            </span>
            {onScrollToFeed && (
              <button
                type="button"
                onClick={triggerFeedScroll}
                className="text-slate-300 hover:text-white underline underline-offset-4 transition-colors"
              >
                {en ? 'Read notes' : 'Baca tulisan'} →
              </button>
            )}
          </div>
        </div>
      </section>
    );
  }

  // 5. Typographic Poster Frame (Ref: Crisp 1px poster border, giant stacked tight Bricolage Grotesque, calm subtitle, accent arrow link)
  if (heroStyle === 'typographic-poster-frame') {
    const stackedLines =
      heroHighlight && heroHighlight.trim()
        ? [parts.before.trim(), parts.keyword.trim(), parts.after.trim()].filter(Boolean)
        : splitBoldDisplayLines(cleanTitle, 3);

    return (
      <section className={compactMobile ? 'mb-6' : 'mb-10'}>
        <div
          className={`rounded-xl border ${
            isDark ? 'border-slate-700 bg-slate-950/75' : 'border-slate-300 bg-white'
          } ${compactMobile ? 'p-6' : 'p-8 sm:p-12 lg:p-16'}`}
        >
          {showKicker && cleanKicker && (
            <p className={`text-xs font-semibold tracking-wide mb-5 ${baseMuted}`}>{cleanKicker}</p>
          )}

          <h1
            style={{ fontFamily: resolvedFont }}
            className={`${
              compactMobile
                ? 'text-[2.1rem]'
                : 'text-4xl sm:text-6xl lg:text-[4.25rem]'
            } font-extrabold tracking-[-0.04em] leading-[0.95] max-w-4xl ${baseTextPrimary}`}
          >
            {stackedLines.map((line, i) => {
              const isLast = i === stackedLines.length - 1;
              return (
                <span
                  key={`${line}-${i}`}
                  className="block"
                  style={isLast ? { color: hp.secondaryText } : undefined}
                >
                  {line}
                </span>
              );
            })}
          </h1>

          {cleanDesc && (
            <p
              className={`mt-7 ${
                compactMobile ? 'text-sm' : 'text-base sm:text-lg'
              } leading-relaxed max-w-xl ${baseTextSecondary}`}
            >
              {cleanDesc}
            </p>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-5">
            {onScrollToFeed ? (
              <button
                type="button"
                onClick={triggerFeedScroll}
                className="inline-flex items-center gap-2 text-sm font-semibold hover:underline underline-offset-4"
                style={{ color: hp.primaryText }}
              >
                <span>{en ? 'See recent writing' : 'Lihat tulisan terbaru'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <span className="inline-flex items-center gap-2 text-sm font-semibold" style={{ color: hp.primaryText }}>
                <span>{en ? 'See recent writing' : 'Lihat tulisan terbaru'}</span>
                <ArrowRight className="w-4 h-4" />
              </span>
            )}
          </div>
        </div>

        <div className={`mt-2 flex items-center justify-end text-[11px] ${baseMuted}`}>
          <span>
            {cleanAuthor} · {totalNotesCount > 0 ? `${totalNotesCount} ${en ? 'notes' : 'catatan'}` : 'Mind Log'}
          </span>
        </div>
      </section>
    );
  }

  // 6. Inline Media & Doodle Accent (Ref: Centered expressive type with 2 inline rounded mini visual tiles + smooth curved loop-arrow SVG doodle)
  if (heroStyle === 'inline-media-doodle') {
    return (
      <section
        className={`rounded-2xl border ${baseBorder} text-center flex flex-col items-center ${
          compactMobile ? 'p-5 mb-6' : 'p-7 sm:p-12 lg:p-14 mb-10'
        }`}
        style={{ background: hp.gradientBackdrop }}
      >
        {showKicker && cleanKicker && (
          <p className={`text-xs font-medium mb-4 ${baseMuted}`}>{cleanKicker}</p>
        )}

        <h1
          style={{ fontFamily: resolvedFont }}
          className={`${
            compactMobile
              ? 'text-[1.75rem]'
              : 'text-3xl sm:text-5xl lg:text-[3.45rem]'
          } font-bold tracking-[-0.03em] leading-[1.2] text-balance max-w-4xl ${baseTextPrimary}`}
        >
          <span>{parts.before}</span>

          {/* Inline mini visual tiles cluster */}
          <span
            aria-hidden="true"
            className="inline-flex items-center gap-1 align-middle mx-2 px-1.5 py-1 rounded-xl border bg-white/95 dark:bg-slate-900/95 shadow-xs"
            style={{ borderColor: hp.highlightBorder }}
          >
            <span
              className="w-4 h-4 sm:w-5 sm:h-5 rounded-md inline-block"
              style={{ backgroundColor: hp.primary }}
            />
            <span
              className="w-4 h-4 sm:w-5 sm:h-5 rounded-full inline-block"
              style={{ backgroundColor: hp.secondary }}
            />
            <span
              className="w-3 h-4 sm:w-3.5 sm:h-5 rounded-sm inline-block border"
              style={{ borderColor: hp.primary, backgroundColor: hp.highlightBg }}
            />
          </span>

          {/* Hand-drawn curved loop-arrow doodle */}
          <span aria-hidden="true" className="inline-flex items-center align-middle mx-1.5">
            <svg
              viewBox="0 0 64 28"
              className={compactMobile ? 'w-10 h-5' : 'w-14 h-7'}
              fill="none"
            >
              <path
                d="M4 22C13 8 28 5 35 12C40 17 34 24 28 21C22 18 27 8 42 10C49 11 54 14 59 17"
                stroke={hp.secondary}
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M52 11L60 17L51 21"
                stroke={hp.secondary}
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>

          <span style={{ color: hp.primaryText }}>{parts.keyword}</span>

          {/* Second inline rounded visual emblem */}
          <span
            aria-hidden="true"
            className="inline-flex items-center justify-center align-middle mx-2 px-2.5 py-1 rounded-xl border shadow-xs"
            style={{
              backgroundColor: hp.secondary,
              borderColor: hp.highlightBorder,
              color: hp.onSecondaryText,
            }}
          >
            <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />
          </span>

          <span>{parts.after}</span>
        </h1>

        {cleanDesc && (
          <p
            className={`mt-5 ${
              compactMobile ? 'text-sm' : 'text-base sm:text-lg'
            } leading-relaxed max-w-2xl ${baseTextSecondary}`}
          >
            {cleanDesc}
          </p>
        )}

        {topTags.length > 0 && (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs">
            {topTags.slice(0, 4).map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onSelectTag?.(tag)}
                className={`px-2.5 py-1 rounded-md border font-mono transition-colors ${
                  selectedTag === tag
                    ? 'font-semibold'
                    : `${baseBorder} bg-white/75 dark:bg-slate-900/75 ${baseMuted}`
                }`}
                style={
                  selectedTag === tag
                    ? {
                        backgroundColor: hp.highlightBg,
                        borderColor: hp.highlightBorder,
                        color: hp.highlightText,
                      }
                    : undefined
                }
              >
                #{tag}
              </button>
            ))}
          </div>
        )}
      </section>
    );
  }

  // 7. Centered Stack (Ref: 1px framed architectural stage, centered uppercase tracked kicker box, 3-line balanced display, calm subtitle, dual CTAs, subtle companion topics)
  if (heroStyle === 'centered-stack') {
    const stackedLines =
      heroHighlight && heroHighlight.trim()
        ? [parts.before.trim(), parts.keyword.trim(), parts.after.trim()].filter(Boolean)
        : splitBoldDisplayLines(cleanTitle, 3);

    return (
      <section
        className={`rounded-2xl border ${
          isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-white'
        } text-center flex flex-col items-center ${
          compactMobile ? 'p-6 mb-6' : 'p-8 sm:p-12 lg:p-14 mb-10'
        }`}
      >
        {showKicker && cleanKicker && (
          <p
            className="text-[11px] font-semibold uppercase tracking-[0.14em] px-3.5 py-1 rounded-md border mb-5"
            style={{
              backgroundColor: hp.highlightBg,
              borderColor: hp.highlightBorder,
              color: hp.highlightText,
            }}
          >
            {cleanKicker}
          </p>
        )}

        <h1
          style={{ fontFamily: resolvedFont }}
          className={`${
            compactMobile
              ? 'text-[1.75rem]'
              : 'text-3xl sm:text-5xl lg:text-[3.35rem]'
          } font-bold tracking-[-0.03em] leading-[1.06] text-balance max-w-3xl ${baseTextPrimary}`}
        >
          {stackedLines.map((line, i) => (
            <span
              key={`${line}-${i}`}
              className="block"
              style={
                i === stackedLines.length - 1 ? { color: hp.primaryText } : undefined
              }
            >
              {line}
            </span>
          ))}
        </h1>

        {cleanDesc && (
          <p
            className={`mt-5 ${
              compactMobile ? 'text-sm' : 'text-base sm:text-lg'
            } leading-relaxed max-w-xl ${baseTextSecondary}`}
          >
            {cleanDesc}
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {onScrollToFeed && (
            <button
              type="button"
              onClick={triggerFeedScroll}
              className="px-5 py-2.5 rounded-lg text-xs font-semibold transition-opacity hover:opacity-90"
              style={{ backgroundColor: hp.primary, color: hp.onPrimaryText }}
            >
              {en ? 'Start Reading' : 'Mulai Membaca'}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (onSelectTag && topTags[0]) {
                onSelectTag(selectedTag === topTags[0] ? '' : topTags[0]);
              } else {
                triggerFeedScroll();
              }
            }}
            className={`px-5 py-2.5 rounded-lg text-xs font-semibold border ${baseBorder} ${baseTextPrimary} hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors`}
          >
            {topTags[0] ? `#${topTags[0]}` : cleanAuthor}
          </button>
        </div>

        {(topTags.length > 0 || cleanAuthor) && (
          <div className="mt-7 pt-5 border-t border-slate-100 dark:border-slate-800/80 w-full max-w-2xl flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <span>{cleanAuthor}</span>
            {totalNotesCount > 0 && (
              <span>
                {totalNotesCount} {en ? 'notes' : 'catatan'}
              </span>
            )}
            {topTags.slice(0, 3).map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onSelectTag?.(tag)}
                className="font-mono hover:underline"
              >
                #{tag}
              </button>
            ))}
          </div>
        )}
      </section>
    );
  }

  // 8. Gradient Backdrop + Search Context (Ref: Rich deep organic mesh gradient, crisp white display typography, active topic tabs + integrated search + underlined trending tags)
  if (heroStyle === 'gradient-backdrop-search') {
    const dotPatternId = `ml-mesh-dots-${paletteId}`;
    return (
      <section
        className={`relative overflow-hidden rounded-2xl text-white ${
          compactMobile ? 'p-5 mb-6 space-y-4' : 'p-6 sm:p-10 lg:p-12 mb-8 space-y-6'
        }`}
        style={{ background: hp.vividMeshBackdrop }}
      >
        {/* Subtle dot texture on right edge echoing contemporary creative search backdrop */}
        <svg
          aria-hidden="true"
          className="absolute right-0 top-0 bottom-0 w-44 h-full opacity-20 pointer-events-none"
          fill="none"
        >
          <defs>
            <pattern id={dotPatternId} width="14" height="14" patternUnits="userSpaceOnUse">
              <rect x="2" y="2" width="5" height="5" rx="1" fill="#ffffff" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${dotPatternId})`} />
        </svg>

        <div className="relative z-10 max-w-3xl">
          {showKicker && cleanKicker && (
            <p className="text-xs font-semibold tracking-wide text-white/85 mb-3">
              {cleanKicker}
            </p>
          )}
          <h1
            style={{ fontFamily: resolvedFont }}
            className={`${
              compactMobile
                ? 'text-2xl'
                : 'text-3xl sm:text-4xl lg:text-[3.15rem]'
            } font-extrabold tracking-[-0.03em] leading-[1.06] text-balance text-white`}
          >
            {cleanTitle}
          </h1>
          {cleanDesc && (
            <p
              className={`mt-3.5 ${
                compactMobile ? 'text-sm' : 'text-base sm:text-lg'
              } leading-relaxed max-w-2xl text-white/85`}
            >
              {cleanDesc}
            </p>
          )}
        </div>

        {/* Category / Topic Filter Tabs */}
        <div className="relative z-10 flex flex-wrap items-center gap-5 text-xs sm:text-sm font-semibold">
          <button
            type="button"
            onClick={() => onSelectTag?.('')}
            className={`pb-1.5 border-b-2 transition-colors ${
              !selectedTag ? 'text-white' : 'text-white/75 hover:text-white border-transparent'
            }`}
            style={!selectedTag ? { borderBottomColor: hp.darkSurfaceSecondary } : undefined}
          >
            {en ? 'All Notes' : 'Semua'}
          </button>
          {topTags.slice(0, 4).map((tag) => {
            const active = selectedTag === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => onSelectTag?.(active ? '' : tag)}
                className={`pb-1.5 border-b-2 transition-colors ${
                  active ? 'text-white' : 'text-white/75 hover:text-white border-transparent'
                }`}
                style={active ? { borderBottomColor: hp.darkSurfaceSecondary } : undefined}
              >
                #{tag}
              </button>
            );
          })}
        </div>

        {searchSlot && <div className="relative z-10">{searchSlot}</div>}

        {topTags.length > 0 && (
          <div className="relative z-10 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-white/85">
            <span className="font-medium text-white/75">
              {en ? 'Popular:' : 'Populer:'}
            </span>
            {topTags.slice(0, 4).map((tag, idx) => (
              <span key={tag} className="inline-flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onSelectTag?.(tag)}
                  className="underline underline-offset-4 hover:text-white font-medium"
                >
                  #{tag}
                </button>
                {idx < Math.min(topTags.length, 4) - 1 && (
                  <span aria-hidden="true" className="text-white/45">
                    ·
                  </span>
                )}
              </span>
            ))}
          </div>
        )}
      </section>
    );
  }

  // 9. Bold Display Block (Ref: Condensed athletic uppercase stack on saturated gradient panel, crisp white rectangular CTA, dark contrast companion strip)
  if (heroStyle === 'bold-display-block') {
    const customHighlight = (heroHighlight || '').trim();
    const lines = customHighlight
      ? [parts.before.trim(), parts.keyword.trim(), parts.after.trim()].filter(Boolean)
      : splitBoldDisplayLines(cleanTitle, 3);
    const accentIdx = customHighlight
      ? Math.max(0, lines.findIndex((l) => l.toLowerCase() === customHighlight.toLowerCase()))
      : lines.length - 1;

    return (
      <section
        className={`relative overflow-hidden rounded-2xl text-white ${
          compactMobile ? 'p-5 mb-6' : 'p-6 sm:p-10 lg:p-12 mb-10'
        }`}
        style={{
          background: `linear-gradient(135deg, ${hp.vividPrimaryDeep} 0%, ${hp.primary} 58%, ${hp.vividSecondaryDeep} 100%)`,
        }}
      >
        <div
          className={`grid ${
            compactMobile ? 'grid-cols-1 gap-5' : 'grid-cols-1 lg:grid-cols-12 gap-8 items-end'
          }`}
        >
          <div className={compactMobile ? '' : 'lg:col-span-8'}>
            {showKicker && cleanKicker && (
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/85 mb-4">
                {cleanKicker}
              </p>
            )}

            <h1
              style={{ fontFamily: resolvedFont }}
              className={`${
                compactMobile
                  ? 'text-[2.25rem]'
                  : 'text-4xl sm:text-6xl lg:text-[4.5rem]'
              } font-extrabold uppercase tracking-[0.01em] leading-[0.92] space-y-1`}
            >
              {lines.map((line, i) => {
                const isHighlightedLine = i === accentIdx;
                return (
                  <span
                    key={`${line}-${i}`}
                    className={`block w-fit ${
                      isHighlightedLine ? 'px-3 py-0.5 rounded-md' : 'text-white'
                    }`}
                    style={
                      isHighlightedLine
                        ? {
                            backgroundColor: hp.secondary,
                            color: hp.onSecondaryText,
                          }
                        : undefined
                    }
                  >
                    {line}
                  </span>
                );
              })}
            </h1>

            {cleanDesc && (
              <p
                className={`mt-5 ${
                  compactMobile ? 'text-sm' : 'text-base sm:text-lg'
                } leading-relaxed max-w-xl text-white/90`}
              >
                {cleanDesc}
              </p>
            )}

            {onScrollToFeed && (
              <div className="mt-6">
                <button
                  type="button"
                  onClick={triggerFeedScroll}
                  className="px-5 py-2.5 rounded-md bg-white text-slate-900 hover:bg-slate-100 text-xs font-extrabold uppercase tracking-wider transition-colors"
                >
                  {en ? 'Explore All Notes' : 'Lihat Semua Catatan'}
                </button>
              </div>
            )}
          </div>

          {!compactMobile && (
            <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
              <div className="rounded-xl bg-slate-950/35 backdrop-blur-sm border border-white/15 p-4">
                <p
                  className="text-[11px] font-bold uppercase tracking-wider"
                  style={{ color: hp.darkSurfaceSecondary }}
                >
                  {cleanAuthor}
                </p>
                <p className="mt-1 text-xs text-white/85 leading-relaxed">
                  {totalNotesCount > 0
                    ? en
                      ? `${totalNotesCount} curated notes & personal reflections.`
                      : `${totalNotesCount} catatan terkurasi & refleksi pribadi.`
                    : en
                    ? 'High-impact typography & clean reading flow.'
                    : 'Tipografi tegas & alur baca yang fokus.'}
                </p>
              </div>

              {topTags.length > 0 && (
                <div className="rounded-xl bg-white/95 text-slate-900 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {en ? 'Featured Topics' : 'Topik Utama'}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {topTags.slice(0, 3).map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => onSelectTag?.(tag)}
                        className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[11px] font-mono font-semibold text-slate-800"
                      >
                        #{tag}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    );
  }

  // 0. Clean Editorial Default
  return (
    <section className={compactMobile ? 'mb-6' : 'max-w-3xl mb-10'}>
      {showKicker && cleanKicker && (
        <p className={`text-xs font-medium mb-3 ${baseMuted}`}>{cleanKicker}</p>
      )}
      <h1
        style={{ fontFamily: resolvedFont }}
        className={`${
          compactMobile
            ? 'text-2xl'
            : 'text-3xl sm:text-4xl lg:text-[2.75rem]'
        } font-bold tracking-tight leading-[1.15] text-balance ${baseTextPrimary}`}
      >
        {cleanTitle}
      </h1>
      {cleanDesc && (
        <p
          className={`mt-4 ${
            compactMobile ? 'text-sm' : 'text-base sm:text-lg'
          } leading-relaxed max-w-2xl ${baseTextSecondary}`}
        >
          {cleanDesc}
        </p>
      )}
    </section>
  );
}
