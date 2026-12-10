import type {
  LogoFontId,
  LogoSloganFontId,
  LogoSloganLayoutId,
  LogoWordmarkMode,
} from '../types/note';
import type { ResolvedLogoVariant } from './palettes';

export interface LogoFontDefinition {
  id: LogoFontId;
  nameId: string;
  nameEn: string;
  cssFamily: string;
  sample: string;
}

export const LOGO_FONT_OPTIONS: LogoFontDefinition[] = [
  {
    id: 'auto',
    nameId: 'Otomatis Sesuai Gaya Logo (Rekomendasi)',
    nameEn: 'Auto per Logo Style (Recommended)',
    cssFamily: 'var(--font-display)',
    sample: 'Auto',
  },
  {
    id: 'bricolage',
    nameId: 'Bricolage Grotesque (Ekspresif Modern)',
    nameEn: 'Bricolage Grotesque (Expressive Contemporary)',
    cssFamily: 'var(--font-bricolage)',
    sample: 'Studio',
  },
  {
    id: 'outfit',
    nameId: 'Outfit (Geometris Bersih)',
    nameEn: 'Outfit (Crisp Geometric)',
    cssFamily: 'var(--font-outfit)',
    sample: 'Modern',
  },
  {
    id: 'fraunces',
    nameId: 'Fraunces (Serif Editorial Hangat)',
    nameEn: 'Fraunces (Warm Optical Serif)',
    cssFamily: 'var(--font-fraunces)',
    sample: 'Journal',
  },
  {
    id: 'playfair',
    nameId: 'Playfair Display (Serif Majalah Klasik)',
    nameEn: 'Playfair Display (Classic Masthead)',
    cssFamily: 'var(--font-serif)',
    sample: 'Gazette',
  },
  {
    id: 'urbanist',
    nameId: 'Urbanist (Minimalis Kontras)',
    nameEn: 'Urbanist (Minimal Sleek)',
    cssFamily: 'var(--font-urbanist)',
    sample: 'Minimal',
  },
  {
    id: 'condensed',
    nameId: 'Barlow Condensed (Tinggi & Padat)',
    nameEn: 'Barlow Condensed (Tall Architectural)',
    cssFamily: 'var(--font-condensed)',
    sample: 'STAMP',
  },
  {
    id: 'jakarta',
    nameId: 'Plus Jakarta Sans (Tech Sans Tegas)',
    nameEn: 'Plus Jakarta Sans (Crisp Tech Sans)',
    cssFamily: 'var(--font-display)',
    sample: 'Tech',
  },
  {
    id: 'mono',
    nameId: 'JetBrains Mono (Monospace Developer)',
    nameEn: 'JetBrains Mono (Developer Mono)',
    cssFamily: 'var(--font-mono)',
    sample: 'dev_log',
  },
];

export interface LogoSloganLayoutDefinition {
  id: LogoSloganLayoutId;
  nameId: string;
  nameEn: string;
  summaryId: string;
  summaryEn: string;
}

export const LOGO_SLOGAN_LAYOUT_OPTIONS: LogoSloganLayoutDefinition[] = [
  {
    id: 'stacked-below',
    nameId: 'Bertumpuk di Bawah',
    nameEn: 'Stacked Below',
    summaryId: 'Slogan diletakkan rapi di bawah logo utama dengan ritme editorial klasik.',
    summaryEn: 'Clean subtitle positioned directly beneath the primary brand wordmark.',
  },
  {
    id: 'inline-divider',
    nameId: 'Sejajar Garis Vertikal ( | )',
    nameEn: 'Inline Vertical Divider',
    summaryId: 'Logo dan slogan sejajar satu baris dipisahkan garis tipis vertikal.',
    summaryEn: 'Horizontal single-row lockup separated by a crisp vertical hairline rule.',
  },
  {
    id: 'inline-slash',
    nameId: 'Sejajar Garis Miring ( / )',
    nameEn: 'Inline Slash Lockup',
    summaryId: 'Gaya studio kreatif modern dengan pemisah tanda miring tipis sejajar baris.',
    summaryEn: 'Contemporary design-studio lockup using an accent forward slash separator.',
  },
  {
    id: 'kicker-above',
    nameId: 'Micro-Kicker di Atas Logo',
    nameEn: 'Micro-Kicker Above',
    summaryId: 'Teks slogan mungil diletakkan di atas wordmark logo ala tajuk koran/majalah.',
    summaryEn: 'Compact eyebrow slogan stacked above the main wordmark like a masthead.',
  },
  {
    id: 'accent-tag-inline',
    nameId: 'Label Aksen di Samping',
    nameEn: 'Inline Accent Label',
    summaryId: 'Slogan diberi latar aksen lembut di sebelah logo agar langsung terbaca.',
    summaryEn: 'Slogan rendered inside a subtle palette-tinted frame next to the logo.',
  },
  {
    id: 'hidden',
    nameId: 'Sembunyikan di Header',
    nameEn: 'Compact Logo Only',
    summaryId: 'Menampilkan logo saja di header atas tanpa menghapus teks slogan tersimpan.',
    summaryEn: 'Shows only the brand mark in the navbar while keeping your slogan text saved.',
  },
];

export interface LogoSloganFontDefinition {
  id: LogoSloganFontId;
  nameId: string;
  nameEn: string;
  cssFamily: string;
  isItalic?: boolean;
  isUppercase?: boolean;
}

export const LOGO_SLOGAN_FONT_OPTIONS: LogoSloganFontDefinition[] = [
  {
    id: 'auto',
    nameId: 'Otomatis Serasi (Auto Pairing)',
    nameEn: 'Auto Harmonized Pair',
    cssFamily: 'var(--font-sans)',
  },
  {
    id: 'sans',
    nameId: 'DM Sans (Netral Bersih)',
    nameEn: 'DM Sans (Clean Neutral)',
    cssFamily: 'var(--font-sans)',
  },
  {
    id: 'jakarta',
    nameId: 'Plus Jakarta Sans (Modern Rapi)',
    nameEn: 'Plus Jakarta Sans (Crisp Modern)',
    cssFamily: 'var(--font-display)',
  },
  {
    id: 'fraunces-italic',
    nameId: 'Fraunces Italic (Sastra Hangat)',
    nameEn: 'Fraunces Italic (Warm Literary)',
    cssFamily: 'var(--font-fraunces)',
    isItalic: true,
  },
  {
    id: 'playfair-italic',
    nameId: 'Playfair Italic (Majalah Klasik)',
    nameEn: 'Playfair Italic (Editorial Serif)',
    cssFamily: 'var(--font-serif)',
    isItalic: true,
  },
  {
    id: 'urbanist',
    nameId: 'Urbanist Ringan (Airy Minimal)',
    nameEn: 'Urbanist Light (Airy Minimal)',
    cssFamily: 'var(--font-urbanist)',
  },
  {
    id: 'condensed',
    nameId: 'Barlow Condensed (Kaps Padat)',
    nameEn: 'Barlow Condensed (Tight Caps)',
    cssFamily: 'var(--font-condensed)',
    isUppercase: true,
  },
  {
    id: 'mono',
    nameId: 'JetBrains Mono (Teknis / Kode)',
    nameEn: 'JetBrains Mono (Technical Mono)',
    cssFamily: 'var(--font-mono)',
  },
];

export interface LogoWordmarkModeDefinition {
  id: LogoWordmarkMode;
  nameId: string;
  nameEn: string;
  descId: string;
  descEn: string;
}

export const LOGO_WORDMARK_MODE_OPTIONS: LogoWordmarkModeDefinition[] = [
  {
    id: 'solid',
    nameId: 'Satu Warna Solid',
    nameEn: 'Solid Ink',
    descId: 'Seluruh teks logo memakai warna tinta utama yang bersih.',
    descEn: 'Uniform clean primary ink across the entire wordmark.',
  },
  {
    id: 'dual-tone',
    nameId: 'Dua Warna Aksen',
    nameEn: 'Dual-Tone Accent',
    descId: 'Kata terakhir pada logo disorot menggunakan warna aksen palet.',
    descEn: 'Highlights the trailing word using your active palette accent.',
  },
  {
    id: 'editorial-mix',
    nameId: 'Kontras Berat + Miring',
    nameEn: 'Editorial Weight + Italic',
    descId: 'Memadukan huruf reguler di awal dengan kata akhir tebal miring beraksen.',
    descEn: 'Pairs a lighter opening word with an italic accent-colored closing word.',
  },
];

export function isValidLogoFont(val: unknown): val is LogoFontId {
  return typeof val === 'string' && LOGO_FONT_OPTIONS.some((o) => o.id === val);
}

export function isValidLogoSloganLayout(val: unknown): val is LogoSloganLayoutId {
  return typeof val === 'string' && LOGO_SLOGAN_LAYOUT_OPTIONS.some((o) => o.id === val);
}

export function isValidLogoSloganFont(val: unknown): val is LogoSloganFontId {
  return typeof val === 'string' && LOGO_SLOGAN_FONT_OPTIONS.some((o) => o.id === val);
}

export function isValidLogoWordmarkMode(val: unknown): val is LogoWordmarkMode {
  return typeof val === 'string' && LOGO_WORDMARK_MODE_OPTIONS.some((o) => o.id === val);
}

export function resolveLogoFontFamily(
  logoFont: LogoFontId | undefined,
  variant: ResolvedLogoVariant
): string {
  if (logoFont && logoFont !== 'auto') {
    const found = LOGO_FONT_OPTIONS.find((f) => f.id === logoFont);
    if (found) return found.cssFamily;
  }

  switch (variant) {
    case 'auto-terminal':
    case 'terminal-badge':
      return 'var(--font-mono)';
    case 'editorial-split-rule':
      return 'var(--font-fraunces)';
    case 'auto-editorial':
    case 'editorial-minimalist':
      return 'var(--font-bricolage)';
    case 'boxed-stamp':
      return 'var(--font-condensed)';
    case 'monogram-emblem':
    case 'pill-soft-emblem':
      return 'var(--font-outfit)';
    case 'auto-industrial':
      return 'var(--font-outfit)';
    default:
      return 'var(--font-display)';
  }
}

export function resolveLogoSloganTypography(
  sloganFont: LogoSloganFontId | undefined,
  logoFont: LogoFontId | undefined,
  variant: ResolvedLogoVariant
): {
  cssFamily: string;
  isItalic: boolean;
  isUppercase: boolean;
} {
  if (sloganFont && sloganFont !== 'auto') {
    const found = LOGO_SLOGAN_FONT_OPTIONS.find((f) => f.id === sloganFont);
    if (found) {
      return {
        cssFamily: found.cssFamily,
        isItalic: Boolean(found.isItalic),
        isUppercase: Boolean(found.isUppercase),
      };
    }
  }

  // Smart auto-pairing: contrast slogan typography with wordmark typography
  if (variant === 'auto-terminal' || variant === 'terminal-badge' || logoFont === 'mono') {
    return { cssFamily: 'var(--font-mono)', isItalic: false, isUppercase: false };
  }
  if (
    variant === 'editorial-split-rule' ||
    logoFont === 'bricolage' ||
    logoFont === 'outfit'
  ) {
    return { cssFamily: 'var(--font-fraunces)', isItalic: true, isUppercase: false };
  }
  if (logoFont === 'fraunces' || logoFont === 'playfair') {
    return { cssFamily: 'var(--font-urbanist)', isItalic: false, isUppercase: false };
  }
  if (variant === 'boxed-stamp' || logoFont === 'condensed') {
    return { cssFamily: 'var(--font-display)', isItalic: false, isUppercase: true };
  }
  return { cssFamily: 'var(--font-sans)', isItalic: false, isUppercase: false };
}

export function extractLogoMonogram(logoText: string): string {
  const clean = (logoText || '').trim();
  if (!clean) return 'ML';
  const words = clean
    .replace(/[^a-zA-Z0-9\s-]/g, ' ')
    .split(/[\s-]+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  const single = words[0] || clean;
  const capitals = single.match(/[A-Z]/g);
  if (capitals && capitals.length >= 2) {
    return `${capitals[0]}${capitals[1]}`.toUpperCase();
  }
  return single.slice(0, 2).toUpperCase();
}

export function splitWordmarkAccent(logoText: string): {
  lead: string;
  accent: string;
} {
  const clean = (logoText || '').trim() || 'Mind Log';
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return {
      lead: `${words.slice(0, -1).join(' ')} `,
      accent: words[words.length - 1],
    };
  }
  if (clean.length >= 4) {
    const mid = Math.ceil(clean.length / 2);
    return {
      lead: clean.slice(0, mid),
      accent: clean.slice(mid),
    };
  }
  return { lead: '', accent: clean };
}
