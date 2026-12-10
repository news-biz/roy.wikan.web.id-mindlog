import {
  Check,
  Monitor,
  Moon,
  Palette,
  RotateCcw,
  Search,
  Smartphone,
  Sun,
  Upload,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  HERO_FONT_OPTIONS,
  HERO_STYLE_OPTIONS,
  generateHarmonizedHeroPalette,
  normalizeHexColor,
} from '../lib/heroThemes';
import { isEnglishLang } from '../lib/i18n';
import { compressImageToWebP } from '../lib/imageCompressor';
import { THEME_PALETTES } from '../lib/palettes';
import type { StorageAdapter } from '../lib/storage/adapter';
import type { DevLogConfig, HeroFontId, HeroStyleId } from '../types/note';
import { HeroSection } from './HeroSection';

interface HeroCustomizerProps {
  site: DevLogConfig['site'];
  backendLabel: string;
  isDark: boolean;
  storage?: StorageAdapter;
  compact?: boolean;
  standalone?: boolean;
  onUpdateHero: (
    patch: Partial<
      Pick<
        DevLogConfig['site'],
        'heroStyle' | 'heroFont' | 'heroHighlight' | 'heroAccentOverride' | 'heroBgImageUrl'
      >
    >,
    immediateRemote?: boolean
  ) => void;
}

function HeroStyleMiniDiagram({
  styleId,
  primary,
  secondary,
}: {
  styleId: HeroStyleId;
  primary: string;
  secondary: string;
}) {
  switch (styleId) {
    case 'editorial-serif-boxed':
      return (
        <svg viewBox="0 0 88 44" className="w-full h-10" fill="none" aria-hidden="true">
          <rect x="4" y="10" width="42" height="7" rx="2" fill="currentColor" fillOpacity="0.8" />
          <rect
            x="4"
            y="22"
            width="48"
            height="13"
            rx="4"
            fill={secondary}
            fillOpacity="0.18"
            stroke={secondary}
            strokeWidth="1.5"
          />
          <rect x="10" y="26.5" width="36" height="4" rx="1.5" fill={secondary} />
        </svg>
      );
    case 'photo-overlay-editorial':
      return (
        <svg viewBox="0 0 88 44" className="w-full h-10" fill="none" aria-hidden="true">
          <rect x="2" y="2" width="84" height="40" rx="5" fill="#1e293b" />
          <path d="M46 42L64 20L84 42H46Z" fill="#334155" />
          <rect x="8" y="9" width="24" height="3" rx="1.5" fill={secondary} />
          <rect x="8" y="15" width="44" height="6" rx="1.5" fill="#ffffff" />
          <rect x="8" y="24" width="32" height="3" rx="1.5" fill="#cbd5e1" />
        </svg>
      );
    case 'split-typography-art':
      return (
        <svg viewBox="0 0 88 44" className="w-full h-10" fill="none" aria-hidden="true">
          <rect x="4" y="10" width="40" height="6" rx="1.5" fill="currentColor" fillOpacity="0.85" />
          <rect x="4" y="19" width="32" height="6" rx="1.5" fill={primary} />
          <rect x="4" y="29" width="38" height="3" rx="1.5" fill="currentColor" fillOpacity="0.35" />
          <rect x="52" y="5" width="32" height="34" rx="5" fill={primary} fillOpacity="0.12" stroke={primary} strokeOpacity="0.4" />
          <circle cx="65" cy="20" r="8" fill={primary} fillOpacity="0.45" />
          <circle cx="74" cy="26" r="5" fill={secondary} />
        </svg>
      );
    case 'minimalist-dark-statement':
      return (
        <svg viewBox="0 0 88 44" className="w-full h-10" fill="none" aria-hidden="true">
          <rect x="2" y="2" width="84" height="40" rx="5" fill="#090d16" />
          <rect x="9" y="12" width="28" height="5" rx="1.5" fill="#94a3b8" />
          <rect x="40" y="12" width="34" height="5" rx="1.5" fill="#ffffff" />
          <rect x="40" y="19" width="34" height="2" rx="1" fill={secondary} />
          <rect x="9" y="27" width="44" height="3" rx="1.5" fill="#64748b" />
        </svg>
      );
    case 'typographic-poster-frame':
      return (
        <svg viewBox="0 0 88 44" className="w-full h-10" fill="none" aria-hidden="true">
          <rect x="2" y="2" width="84" height="40" rx="3" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.2" />
          <rect x="9" y="10" width="52" height="7" rx="1.5" fill="currentColor" fillOpacity="0.85" />
          <rect x="9" y="20" width="36" height="7" rx="1.5" fill={secondary} />
          <line x1="9" y1="32" x2="79" y2="32" stroke="currentColor" strokeOpacity="0.2" />
        </svg>
      );
    case 'inline-media-doodle':
      return (
        <svg viewBox="0 0 88 44" className="w-full h-10" fill="none" aria-hidden="true">
          <rect x="4" y="12" width="22" height="6" rx="1.5" fill="currentColor" fillOpacity="0.85" />
          <rect x="29" y="11" width="14" height="8" rx="4" fill={primary} fillOpacity="0.25" stroke={primary} />
          <rect x="46" y="12" width="34" height="6" rx="1.5" fill="currentColor" fillOpacity="0.85" />
          <path d="M46 23C57 20 68 20 80 22" stroke={secondary} strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'centered-stack':
      return (
        <svg viewBox="0 0 88 44" className="w-full h-10" fill="none" aria-hidden="true">
          <rect x="30" y="6" width="28" height="5" rx="2" fill={secondary} fillOpacity="0.25" />
          <rect x="14" y="15" width="60" height="7" rx="1.5" fill="currentColor" fillOpacity="0.85" />
          <rect x="22" y="25" width="44" height="6" rx="1.5" fill={primary} />
          <rect x="24" y="34" width="40" height="3" rx="1.5" fill="currentColor" fillOpacity="0.35" />
        </svg>
      );
    case 'gradient-backdrop-search':
      return (
        <svg viewBox="0 0 88 44" className="w-full h-10" fill="none" aria-hidden="true">
          <rect x="2" y="2" width="84" height="40" rx="5" fill={primary} fillOpacity="0.14" stroke={primary} strokeOpacity="0.35" />
          <rect x="8" y="8" width="48" height="6" rx="1.5" fill="currentColor" fillOpacity="0.85" />
          <rect x="8" y="17" width="34" height="3" rx="1.5" fill="currentColor" fillOpacity="0.4" />
          <rect x="8" y="26" width="72" height="10" rx="3" fill="#ffffff" stroke={secondary} strokeOpacity="0.5" />
        </svg>
      );
    case 'bold-display-block':
      return (
        <svg viewBox="0 0 88 44" className="w-full h-10" fill="none" aria-hidden="true">
          <rect x="4" y="5" width="54" height="8" rx="1.5" fill="currentColor" fillOpacity="0.9" />
          <rect x="4" y="16" width="40" height="8" rx="1.5" fill="currentColor" fillOpacity="0.9" />
          <rect x="4" y="27" width="48" height="10" rx="2" fill={secondary} />
        </svg>
      );
    case 'usa-university':
      return (
        <svg viewBox="0 0 88 44" className="w-full h-10" fill="none" aria-hidden="true">
          <rect x="2" y="2" width="84" height="40" rx="4" stroke={primary} strokeOpacity="0.45" strokeWidth="1.2" />
          <path d="M2 5C2 3.34 3.34 2 5 2H58V6H2V5Z" fill={primary} />
          <path d="M58 2H83C84.66 2 86 3.34 86 5V6H58V2Z" fill={secondary} />
          <path d="M9 11H15V15.5C15 17.7 13.5 19.2 12 19.9C10.5 19.2 9 17.7 9 15.5V11Z" fill={primary} stroke={secondary} strokeWidth="0.9" />
          <rect x="18" y="12.5" width="20" height="3" rx="1" fill={primary} fillOpacity="0.5" />
          <rect x="9" y="22.5" width="42" height="5.5" rx="1" fill="currentColor" fillOpacity="0.85" />
          <rect x="9" y="30" width="28" height="4.5" rx="1" fill={primary} />
          <rect x="57" y="11" width="23" height="25" rx="2.5" fill={primary} fillOpacity="0.1" stroke={primary} strokeOpacity="0.35" />
          <rect x="57" y="11" width="23" height="5" rx="1.5" fill={primary} />
        </svg>
      );
    case 'usa-church':
      return (
        <svg viewBox="0 0 88 44" className="w-full h-10" fill="none" aria-hidden="true">
          <rect x="2" y="2" width="84" height="40" rx="4" stroke={primary} strokeOpacity="0.35" strokeWidth="1.1" />
          <path d="M39 14V9.5C39 7 41.2 5.2 44 5.2C46.8 5.2 49 7 49 9.5V14" stroke={secondary} strokeWidth="1.1" />
          <path d="M44 7.5V13M41.8 9.6H46.2" stroke={primary} strokeWidth="1.3" strokeLinecap="round" />
          <line x1="18" y1="10" x2="35" y2="10" stroke={primary} strokeOpacity="0.3" />
          <line x1="53" y1="10" x2="70" y2="10" stroke={primary} strokeOpacity="0.3" />
          <rect x="18" y="17" width="52" height="5.5" rx="1.2" fill="currentColor" fillOpacity="0.85" />
          <rect x="30" y="24.5" width="28" height="3" rx="1.5" fill={primary} fillOpacity="0.45" />
          <rect x="10" y="31" width="38" height="7" rx="2" fill={primary} fillOpacity="0.12" stroke={primary} strokeOpacity="0.35" />
          <rect x="51" y="31" width="27" height="7" rx="2" fill={secondary} fillOpacity="0.16" stroke={secondary} strokeOpacity="0.4" />
        </svg>
      );
    case 'usa-patriot-flag':
      return (
        <svg viewBox="0 0 88 44" className="w-full h-10" fill="none" aria-hidden="true">
          <rect x="2" y="2" width="84" height="40" rx="4" stroke="#0A3161" strokeOpacity="0.4" strokeWidth="1.2" />
          <rect x="2" y="2" width="28" height="6" rx="1" fill="#0A3161" />
          <rect x="30" y="2" width="56" height="2" fill="#B31942" />
          <rect x="30" y="4" width="56" height="2" fill="#FFFFFF" />
          <rect x="30" y="6" width="56" height="2" fill="#B31942" />
          <circle cx="8" cy="5" r="0.9" fill="#FFFFFF" />
          <circle cx="13" cy="5" r="0.9" fill="#FFFFFF" />
          <circle cx="18" cy="5" r="0.9" fill="#FFFFFF" />
          <circle cx="23" cy="5" r="0.9" fill="#FFFFFF" />
          <rect x="8" y="14" width="42" height="6" rx="1" fill="currentColor" fillOpacity="0.88" />
          <rect x="8" y="23" width="28" height="5" rx="1" fill="#B31942" />
          <rect x="8" y="31" width="36" height="3" rx="1.5" fill="currentColor" fillOpacity="0.35" />
          <rect x="57" y="13" width="23" height="24" rx="2" fill="#0A3161" fillOpacity="0.08" stroke="#0A3161" strokeOpacity="0.35" />
          <rect x="57" y="13" width="23" height="5.5" rx="1" fill="#0A3161" />
        </svg>
      );
    case 'kemerdekaan-indonesia':
      return (
        <svg viewBox="0 0 88 44" className="w-full h-10" fill="none" aria-hidden="true">
          <rect x="2" y="2" width="84" height="40" rx="4" stroke="#CE1126" strokeOpacity="0.4" strokeWidth="1.2" />
          <rect x="2" y="2" width="84" height="3.5" rx="1" fill="#CE1126" />
          <rect x="2" y="5.5" width="84" height="2.5" fill="#FFFFFF" />
          <rect x="8" y="11" width="18" height="4.5" rx="1" fill="#CE1126" />
          <circle cx="11" cy="13.2" r="1.1" fill="#D4AF37" />
          <rect x="8" y="18" width="42" height="6" rx="1" fill="currentColor" fillOpacity="0.88" />
          <rect x="8" y="26" width="26" height="5" rx="1" fill="#CE1126" />
          <rect x="8" y="33" width="36" height="2.8" rx="1.2" fill="currentColor" fillOpacity="0.35" />
          <rect x="57" y="12" width="23" height="24" rx="2" fill="#CE1126" fillOpacity="0.07" stroke="#D4AF37" strokeOpacity="0.6" />
          <rect x="57" y="12" width="23" height="5.5" rx="1" fill="#CE1126" />
        </svg>
      );
    case 'vatican-city':
      return (
        <svg viewBox="0 0 88 44" className="w-full h-10" fill="none" aria-hidden="true">
          <rect x="2" y="2" width="84" height="40" rx="4" stroke="#D4AF37" strokeOpacity="0.6" strokeWidth="1.2" />
          <rect x="2" y="2" width="42" height="4" rx="1" fill="#F5C400" />
          <rect x="44" y="2" width="42" height="4" rx="1" fill="#FFFFFF" />
          <path d="M9 17L15 11M15 17L9 11" stroke="#D4AF37" strokeWidth="1.2" strokeLinecap="round" />
          <rect x="19" y="12.5" width="22" height="3" rx="1" fill="#7A1B24" fillOpacity="0.55" />
          <rect x="8" y="20" width="42" height="5.5" rx="1" fill="currentColor" fillOpacity="0.85" />
          <rect x="8" y="28" width="27" height="4.5" rx="1" fill="#7A1B24" />
          <rect x="57" y="11" width="23" height="25" rx="2" fill="#D4AF37" fillOpacity="0.1" stroke="#D4AF37" strokeOpacity="0.55" />
          <rect x="57" y="11" width="23" height="5" rx="1" fill="#7A1B24" />
        </svg>
      );
    case 'france-revolution':
      return (
        <svg viewBox="0 0 88 44" className="w-full h-10" fill="none" aria-hidden="true">
          <rect x="2" y="2" width="84" height="40" rx="4" stroke="#002654" strokeOpacity="0.4" strokeWidth="1.2" />
          <rect x="2" y="2" width="28" height="4" rx="1" fill="#002654" />
          <rect x="30" y="2" width="28" height="4" fill="#FFFFFF" />
          <rect x="58" y="2" width="28" height="4" rx="1" fill="#CE1126" />
          <circle cx="12" cy="13.5" r="3" fill="#CE1126" />
          <circle cx="12" cy="13.5" r="1.9" fill="#FFFFFF" />
          <circle cx="12" cy="13.5" r="1" fill="#002654" />
          <rect x="18" y="12" width="20" height="3" rx="1" fill="#002654" fillOpacity="0.55" />
          <rect x="8" y="20" width="42" height="5.5" rx="1" fill="currentColor" fillOpacity="0.85" />
          <rect x="8" y="28" width="27" height="4.5" rx="1" fill="#CE1126" />
          <rect x="57" y="11" width="23" height="25" rx="2" fill="#002654" fillOpacity="0.08" stroke="#002654" strokeOpacity="0.35" />
          <rect x="57" y="11" width="23" height="5" rx="1" fill="#002654" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 88 44" className="w-full h-10" fill="none" aria-hidden="true">
          <rect x="4" y="8" width="26" height="3" rx="1.5" fill="currentColor" fillOpacity="0.35" />
          <rect x="4" y="15" width="60" height="7" rx="1.5" fill="currentColor" fillOpacity="0.85" />
          <rect x="4" y="26" width="48" height="4" rx="1.5" fill="currentColor" fillOpacity="0.4" />
        </svg>
      );
  }
}

export function HeroCustomizer({
  site,
  backendLabel,
  isDark,
  storage,
  compact = false,
  standalone = false,
  onUpdateHero,
}: HeroCustomizerProps) {
  const en = isEnglishLang(site.language);
  const [previewDark, setPreviewDark] = useState<boolean>(isDark);
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setPreviewDark(isDark);
  }, [isDark]);

  const activeStyle: HeroStyleId = site.heroStyle || 'default';
  const activeFont: HeroFontId = site.heroFont || 'auto';
  const activeStyleMeta =
    HERO_STYLE_OPTIONS.find((o) => o.id === activeStyle) || HERO_STYLE_OPTIONS[0];

  const harmonized = useMemo(
    () =>
      generateHarmonizedHeroPalette(
        site.palette,
        previewDark ? 'dark' : 'light',
        site.heroAccentOverride
      ),
    [site.palette, previewDark, site.heroAccentOverride]
  );

  const previewPaletteDef =
    THEME_PALETTES.find((p) => p.id === site.palette) || THEME_PALETTES[0];
  const previewCanvasHex = previewDark ? previewPaletteDef.darkCanvas : previewPaletteDef.lightCanvas;

  // Quick-pick phrases from current heroTitle
  const titleWordChips = useMemo(() => {
    const words = (site.heroTitle || '').trim().split(/\s+/).filter(Boolean);
    const chips: string[] = [];
    for (let i = 0; i < words.length; i++) {
      if (words[i].length >= 3) chips.push(words[i]);
      if (i < words.length - 1) {
        chips.push(`${words[i]} ${words[i + 1]}`);
      }
    }
    return Array.from(new Set(chips)).slice(0, 6);
  }, [site.heroTitle]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !storage) return;
    setPhotoError(null);
    setUploadingPhoto(true);
    try {
      const compressed = await compressImageToWebP(file, {
        maxWidth: 1600,
        maxBytes: 420 * 1024,
      });
      const url = await storage.uploadImage(compressed);
      onUpdateHero({ heroBgImageUrl: url }, true);
    } catch (err) {
      setPhotoError(
        err instanceof Error
          ? err.message
          : en
          ? 'Failed to upload backdrop image.'
          : 'Gagal mengunggah gambar latar.'
      );
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const resolvedPreviewKicker =
    (site.heroKicker || '').trim() ||
    `${backendLabel} · ${
      en
        ? 'Partial AES-GCM Encryption · Auto-SEO JSON-LD'
        : 'Enkripsi Parsial AES-GCM · Auto-SEO JSON-LD'
    }`;

  const previewSearchSlot =
    activeStyle === 'gradient-backdrop-search' ? (
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pointer-events-none">
        <div className="flex-1 flex items-center justify-between rounded-xl bg-white text-slate-500 overflow-hidden shadow-sm">
          <div className="flex items-center gap-2.5 px-3.5 py-2.5 text-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">
              {en
                ? 'Search note titles, summaries, or #tag...'
                : 'Cari judul catatan, ringkasan, atau #tag...'}
            </span>
          </div>
          <span
            className="px-4 py-2.5 text-xs font-bold shrink-0"
            style={{ backgroundColor: harmonized.secondary, color: harmonized.onSecondaryText }}
          >
            {en ? 'Search' : 'Cari'}
          </span>
        </div>
      </div>
    ) : undefined;

  return (
    <div
      className={
        standalone
          ? 'space-y-5'
          : !compact
          ? 'space-y-5'
          : 'pt-4 border-t border-emerald-200/70 dark:border-emerald-800/40 space-y-5'
      }
    >
      {/* Header Studio Hero & Live Preview */}
      <div
        className={
          !compact
            ? 'rounded-xl border border-amber-200/90 dark:border-amber-800/60 bg-amber-50/80 dark:bg-amber-950/25 p-5 sm:p-6 space-y-4'
            : 'space-y-5'
        }
      >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className="text-sm font-display font-bold text-slate-900 dark:text-white">
            {en
              ? 'Hero Sentence Style, Auto Secondary Palette & Live Preview'
              : 'Gaya Kalimat Hero Utama, Palet Sekunder Otomatis & Pratinjau Langsung'}
          </h4>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            {en
              ? 'Pick an editorial hero layout for your frontpage headline, highlight key phrases, and test light/dark & desktop/mobile previews instantly.'
              : 'Pilih gaya tampilan kalimat hero di beranda, tentukan frasa yang disorot, dan uji langsung dalam mode terang/gelap maupun desktop/mobile.'}
          </p>
        </div>

        {/* Dropdown cepat gaya & pilihan font kontemporer */}
        <div className="w-full sm:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
          <div className="w-full sm:w-56">
            <label htmlFor="hero-style-select" className="sr-only">
              {en ? 'Hero Style Preset' : 'Pilihan Gaya Kalimat Hero'}
            </label>
            <select
              id="hero-style-select"
              value={activeStyle}
              onChange={(e) =>
                onUpdateHero({ heroStyle: e.target.value as HeroStyleId }, true)
              }
              className="w-full px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            >
              {HERO_STYLE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {en ? opt.nameEn : opt.nameId}
                </option>
              ))}
            </select>
          </div>

          <div className="w-full sm:w-56">
            <label htmlFor="hero-font-select" className="sr-only">
              {en ? 'Hero Font Family' : 'Pilihan Font Kalimat Hero'}
            </label>
            <select
              id="hero-font-select"
              value={activeFont}
              onChange={(e) =>
                onUpdateHero({ heroFont: e.target.value as HeroFontId }, true)
              }
              className="w-full px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            >
              {HERO_FONT_OPTIONS.map((font) => (
                <option key={font.id} value={font.id}>
                  {en ? font.nameEn : font.nameId}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* LIVE PREVIEW PANEL */}
      <div className="rounded-xl border border-slate-300/80 dark:border-slate-700 overflow-hidden bg-slate-100 dark:bg-slate-950">
        <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100">
            <span>{en ? 'Live Hero Preview' : 'Pratinjau Langsung Hero'}</span>
            <span aria-hidden="true" className="text-slate-400">
              ·
            </span>
            <span className="text-slate-500 dark:text-slate-400 font-normal">
              {en ? activeStyleMeta.nameEn : activeStyleMeta.nameId}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Preview Light / Dark Toggle */}
            <div className="inline-flex items-center gap-1 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setPreviewDark(false)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                  !previewDark
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Sun className="w-3 h-3" />
                <span>{en ? 'Light' : 'Terang'}</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewDark(true)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                  previewDark
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Moon className="w-3 h-3" />
                <span>{en ? 'Dark' : 'Gelap'}</span>
              </button>
            </div>

            {/* Preview Desktop / Mobile Toggle */}
            <div className="inline-flex items-center gap-1 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setPreviewViewport('desktop')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                  previewViewport === 'desktop'
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Monitor className="w-3 h-3" />
                <span>Desktop</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewViewport('mobile')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                  previewViewport === 'mobile'
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Smartphone className="w-3 h-3" />
                <span>Mobile</span>
              </button>
            </div>
          </div>
        </div>

        {/* Preview Canvas */}
        <div className="p-4 sm:p-6 flex justify-center">
          <div
            className={`w-full transition-all duration-200 rounded-xl border ${
              previewViewport === 'mobile'
                ? 'max-w-[390px] p-5 shadow-sm'
                : 'p-6 sm:p-8'
            } ${previewDark ? 'border-slate-800' : 'border-slate-200'}`}
            style={{ backgroundColor: previewCanvasHex }}
          >
            <HeroSection
              heroTitle={site.heroTitle}
              description={site.description}
              kickerText={resolvedPreviewKicker}
              showKicker={site.showHeroKicker !== false}
              heroStyle={activeStyle}
              heroFont={activeFont}
              heroHighlight={site.heroHighlight}
              heroAccentOverride={site.heroAccentOverride}
              heroBgImageUrl={site.heroBgImageUrl}
              paletteId={site.palette}
              isDark={previewDark}
              language={site.language}
              authorName={site.author}
              popularTags={en ? ['architecture', 'notes', 'design'] : ['catatan', 'arsitektur', 'desain']}
              totalNotesCount={6}
              recentNoteTitles={[
                {
                  title: en ? 'Structuring Thoughtful Notes' : 'Merangkai Catatan Terstruktur',
                  slug: '',
                  tag: en ? 'notes' : 'catatan',
                },
                {
                  title: en ? 'Design Systems & Typography' : 'Sistem Desain & Tipografi',
                  slug: '',
                  tag: en ? 'design' : 'desain',
                },
              ]}
              searchSlot={previewSearchSlot}
              compactMobile={previewViewport === 'mobile'}
            />
          </div>
        </div>
      </div>
      </div>

      {/* GRID PILIHAN GAYA HERO (10 KARTU VISUAL) */}
      <div
        className={
          !compact
            ? 'rounded-xl border border-violet-200/90 dark:border-violet-800/60 bg-violet-50/80 dark:bg-violet-950/25 p-5 sm:p-6 space-y-3'
            : 'space-y-2.5'
        }
      >
        <span className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
          {en ? 'Choose Hero Sentence Style' : 'Pilih Variasi Gaya Kalimat Hero'}
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {HERO_STYLE_OPTIONS.map((opt) => {
            const selected = activeStyle === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateHero({ heroStyle: opt.id }, true)}
                className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between gap-2 ${
                  selected
                    ? 'ml-accent-border ring-2 ring-[var(--ml-accent)] bg-white dark:bg-slate-900'
                    : 'border-slate-200 dark:border-slate-800 bg-white/85 dark:bg-slate-900/75 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="text-slate-800 dark:text-slate-200">
                  <HeroStyleMiniDiagram
                    styleId={opt.id}
                    primary={harmonized.primary}
                    secondary={harmonized.secondary}
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between gap-1.5">
                    <p className="text-xs font-display font-bold text-slate-900 dark:text-white leading-snug">
                      {en ? opt.nameEn : opt.nameId}
                    </p>
                    {selected && (
                      <Check className="w-3.5 h-3.5 ml-accent-text shrink-0" />
                    )}
                  </div>
                  {!compact && (
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 leading-snug line-clamp-2">
                      {en ? opt.summaryEn : opt.summaryId}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* FRASA YANG DI-HIGHLIGHT & OPSI FOTO LATAR */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Highlighted Phrase Control */}
        <div
          className={
            !compact
              ? 'rounded-xl border border-teal-200/90 dark:border-teal-800/60 bg-teal-50/80 dark:bg-teal-950/25 p-5 space-y-3'
              : 'rounded-xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/85 p-4 space-y-3'
          }
        >
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={compact ? 'newbie-hero-highlight' : 'hero-highlight-input'}
              className="block text-xs font-semibold text-slate-900 dark:text-white"
            >
              {en
                ? 'Highlighted Keyword / Phrase in Hero (Optional)'
                : 'Frasa / Kata Kunci yang Disorot di Kalimat Hero (Opsional)'}
            </label>
            {(site.heroHighlight || '').trim() && (
              <button
                type="button"
                onClick={() => onUpdateHero({ heroHighlight: '' }, true)}
                className="text-[11px] font-medium ml-accent-text hover:underline whitespace-nowrap"
              >
                {en ? 'Auto-pick' : 'Pilih otomatis'}
              </button>
            )}
          </div>

          <input
            id={compact ? 'newbie-hero-highlight' : 'hero-highlight-input'}
            type="text"
            value={site.heroHighlight || ''}
            onChange={(e) => onUpdateHero({ heroHighlight: e.target.value })}
            placeholder={
              en
                ? 'Leave blank to highlight final phrase automatically...'
                : 'Kosongkan agar sistem memilih kata kunci akhir secara otomatis...'
            }
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />

          {titleWordChips.length > 0 && (
            <div className="space-y-1.5">
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                {en
                  ? 'Tap a phrase from your headline:'
                  : 'Klik cepat frasa dari judul utama Anda:'}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {titleWordChips.map((chip) => {
                  const isMatch =
                    (site.heroHighlight || '').trim().toLowerCase() === chip.toLowerCase();
                  return (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => onUpdateHero({ heroHighlight: chip }, true)}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors ${
                        isMatch
                          ? 'ml-accent-bg border-transparent'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:border-slate-400'
                      }`}
                    >
                      {chip}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Auto Secondary Palette & Optional Accent Override */}
        <div
          className={
            !compact
              ? 'rounded-xl border border-rose-200/90 dark:border-rose-800/60 bg-rose-50/80 dark:bg-rose-950/25 p-5 space-y-3'
              : 'rounded-xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/85 p-4 space-y-3'
          }
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Palette className="w-4 h-4 ml-accent-text shrink-0" />
              <span className="text-xs font-semibold text-slate-900 dark:text-white">
                {en
                  ? 'Harmonized Global + Auto Secondary Palette'
                  : 'Harmonisasi Warna Global + Palet Sekunder Otomatis'}
              </span>
            </div>
            {harmonized.isManualOverride && (
              <button
                type="button"
                onClick={() => onUpdateHero({ heroAccentOverride: '' }, true)}
                className="inline-flex items-center gap-1 text-[11px] font-medium ml-accent-text hover:underline whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{en ? 'Reset to Global' : 'Ikuti Palet Global'}</span>
              </button>
            )}
          </div>

          {/* Derived Swatches */}
          <div className="grid grid-cols-5 gap-2">
            {[
              {
                label: en ? 'Primary' : 'Primer',
                bg: harmonized.primary,
                hex: harmonized.primary,
              },
              {
                label: en ? 'Secondary' : 'Sekunder',
                bg: harmonized.secondary,
                hex: harmonized.secondary,
              },
              {
                label: en ? 'Soft Tint' : 'Latar Tipis',
                bg: harmonized.highlightBg,
                hex: 'Tint',
              },
              {
                label: en ? 'Border' : 'Garis',
                bg: harmonized.highlightBorder,
                hex: 'Border',
              },
              {
                label: en ? 'Safe Text' : 'Teks Kontras',
                bg: harmonized.secondaryText,
                hex: harmonized.secondaryText,
              },
            ].map((sw) => (
              <div key={sw.label} className="space-y-1 text-center">
                <div
                  className="h-7 w-full rounded-md border border-slate-300/70 dark:border-slate-600/70"
                  style={{ backgroundColor: sw.bg }}
                  title={`${sw.label}: ${sw.hex}`}
                />
                <span className="block text-[10px] font-medium text-slate-600 dark:text-slate-300 truncate">
                  {sw.label}
                </span>
              </div>
            ))}
          </div>

          {!compact && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="hero-accent-color-picker"
                  className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap"
                >
                  {en ? 'Manual Accent Override:' : 'Override Warna Aksen (Opsional):'}
                </label>
                <input
                  id="hero-accent-color-picker"
                  type="color"
                  value={normalizeHexColor(site.heroAccentOverride) || harmonized.primary}
                  onChange={(e) =>
                    onUpdateHero({ heroAccentOverride: e.target.value }, true)
                  }
                  className="w-8 h-8 p-0.5 rounded border border-slate-300 dark:border-slate-700 bg-transparent cursor-pointer"
                />
                <input
                  type="text"
                  value={site.heroAccentOverride || ''}
                  onChange={(e) => onUpdateHero({ heroAccentOverride: e.target.value })}
                  placeholder={harmonized.primary}
                  aria-label={en ? 'Hex accent override' : 'Kode hex warna aksen opsional'}
                  className="w-24 px-2 py-1 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                {en ? 'Contrast:' : 'Kontras:'} {harmonized.secondaryContrastRatio}:1
                {harmonized.contrastAdjusted
                  ? en
                    ? ' (auto-tuned AA)'
                    : ' (dijaga aman AA)'
                  : ' (AA)'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* KONFIGURASI KHUSUS PHOTO-OVERLAY EDITORIAL */}
      {activeStyle === 'photo-overlay-editorial' && (
        <div
          className={
            !compact
              ? 'rounded-xl border border-slate-300/90 dark:border-slate-700 bg-slate-100/90 dark:bg-slate-900/75 p-5 space-y-2.5'
              : 'rounded-xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/85 p-4 space-y-2.5'
          }
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="hero-bg-image-input"
              className="block text-xs font-semibold text-slate-900 dark:text-white"
            >
              {en
                ? 'Backdrop Photo URL for Photo-Overlay Editorial (Optional)'
                : 'URL Foto Latar untuk Gaya Photo-Overlay Editorial (Opsional)'}
            </label>
            <div className="flex items-center gap-2">
              {storage && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Upload className="w-3 h-3" />
                    <span>
                      {uploadingPhoto
                        ? en
                          ? 'Uploading...'
                          : 'Mengunggah...'
                        : en
                        ? 'Upload Photo'
                        : 'Unggah Foto'}
                    </span>
                  </button>
                </>
              )}
              {(site.heroBgImageUrl || '').trim() && (
                <button
                  type="button"
                  onClick={() => onUpdateHero({ heroBgImageUrl: '' }, true)}
                  className="text-[11px] font-medium ml-accent-text hover:underline"
                >
                  {en ? 'Use default photo' : 'Pakai foto bawaan'}
                </button>
              )}
            </div>
          </div>

          <input
            id="hero-bg-image-input"
            type="url"
            value={site.heroBgImageUrl || ''}
            onChange={(e) => onUpdateHero({ heroBgImageUrl: e.target.value })}
            placeholder={
              en
                ? 'Leave empty to use built-in editorial desk photography...'
                : 'Kosongkan untuk menggunakan foto meja editorial bawaan...'
            }
            className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
          {photoError && <p className="text-[11px] text-red-600 dark:text-red-400">{photoError}</p>}
        </div>
      )}
    </div>
  );
}
