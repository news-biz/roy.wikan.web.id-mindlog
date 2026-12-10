import type {
  HeroFontId,
  HeroStyleId,
  ThemeBackgroundMode,
  ThemePaletteId,
} from '../types/note';
import { THEME_PALETTES } from './palettes';

export interface HeroFontDefinition {
  id: HeroFontId;
  nameId: string;
  nameEn: string;
  cssFamily: string;
  previewSample: string;
}

export const HERO_FONT_OPTIONS: HeroFontDefinition[] = [
  {
    id: 'auto',
    nameId: 'Otomatis Sesuai Gaya (Rekomendasi)',
    nameEn: 'Auto per Hero Style (Recommended)',
    cssFamily: 'var(--font-display)',
    previewSample: 'Auto Match',
  },
  {
    id: 'bricolage',
    nameId: 'Bricolage Grotesque (Ekspresif Kontemporer)',
    nameEn: 'Bricolage Grotesque (Expressive Neo-Grotesk)',
    cssFamily: 'var(--font-bricolage)',
    previewSample: 'Editorial Bold',
  },
  {
    id: 'outfit',
    nameId: 'Outfit (Geometris Modern)',
    nameEn: 'Outfit (Modern Geometric)',
    cssFamily: 'var(--font-outfit)',
    previewSample: 'Crisp Clean',
  },
  {
    id: 'fraunces',
    nameId: 'Fraunces (Serif Editorial Hangat)',
    nameEn: 'Fraunces (Warm Optical Serif)',
    cssFamily: 'var(--font-fraunces)',
    previewSample: 'Journal Serif',
  },
  {
    id: 'playfair',
    nameId: 'Playfair Display (Serif Majalah Klasik)',
    nameEn: 'Playfair Display (Classic Editorial)',
    cssFamily: 'var(--font-serif)',
    previewSample: 'Classic Press',
  },
  {
    id: 'urbanist',
    nameId: 'Urbanist (Kontras Tipis–Tebal)',
    nameEn: 'Urbanist (Light & Heavy Minimal)',
    cssFamily: 'var(--font-urbanist)',
    previewSample: 'Light / Bold',
  },
  {
    id: 'condensed',
    nameId: 'Barlow Condensed (Poster Tinggi Padat)',
    nameEn: 'Barlow Condensed (Tall Athletic Display)',
    cssFamily: 'var(--font-condensed)',
    previewSample: 'BOLD BLOCK',
  },
  {
    id: 'collegiate',
    nameId: 'Graduate (Varsity USA University)',
    nameEn: 'Graduate (USA University Collegiate)',
    cssFamily: 'var(--font-collegiate)',
    previewSample: 'VARSITY 1886',
  },
  {
    id: 'ivy',
    nameId: 'Libre Baskerville (Akademik Ivy League)',
    nameEn: 'Libre Baskerville (Ivy League Serif)',
    cssFamily: 'var(--font-ivy)',
    previewSample: 'Campus Chronicle',
  },
  {
    id: 'chapel',
    nameId: 'Cinzel (Sanctuary USA Church)',
    nameEn: 'Cinzel (USA Church Sanctuary)',
    cssFamily: 'var(--font-chapel)',
    previewSample: 'GRACE CHAPEL',
  },
  {
    id: 'sacred',
    nameId: 'Cormorant Garamond (Liturgi & Himne)',
    nameEn: 'Cormorant Garamond (Sacred Liturgy Serif)',
    cssFamily: 'var(--font-sacred)',
    previewSample: 'Sunday Reflections',
  },
  {
    id: 'patriot',
    nameId: 'Oswald (USA Patriot Flag Banner)',
    nameEn: 'Oswald (USA Patriot Banner)',
    cssFamily: 'var(--font-patriot)',
    previewSample: 'LIBERTY ARCHIVE',
  },
  {
    id: 'heritage',
    nameId: 'Merriweather (American Heritage Serif)',
    nameEn: 'Merriweather (American Heritage Serif)',
    cssFamily: 'var(--font-heritage)',
    previewSample: 'Founding Broadside',
  },
  {
    id: 'merdeka',
    nameId: 'Bebas Neue (Merdeka Kemerdekaan RI)',
    nameEn: 'Bebas Neue (Indonesia Independence Poster)',
    cssFamily: 'var(--font-merdeka)',
    previewSample: 'DIRGAHAYU RI',
  },
  {
    id: 'proklamasi',
    nameId: 'Lora (Naskah Proklamasi Serif)',
    nameEn: 'Lora (Nusantara Proclamation Serif)',
    cssFamily: 'var(--font-proklamasi)',
    previewSample: 'Suara Nusantara',
  },
  {
    id: 'vatican',
    nameId: 'Cinzel Decorative (Vatican Roman)',
    nameEn: 'Cinzel Decorative (Vatican Papal)',
    cssFamily: 'var(--font-vatican)',
    previewSample: 'BIBLIOTECA VATICANA',
  },
  {
    id: 'apostolic',
    nameId: 'EB Garamond (Apostolic Library Serif)',
    nameEn: 'EB Garamond (Apostolic Library Serif)',
    cssFamily: 'var(--font-apostolic)',
    previewSample: 'Codex & Archives',
  },
  {
    id: 'revolution',
    nameId: 'Bodoni Moda (France Revolution 1789)',
    nameEn: 'Bodoni Moda (France Revolution Didone)',
    cssFamily: 'var(--font-revolution)',
    previewSample: 'LIBERTÉ 1789',
  },
  {
    id: 'gazette',
    nameId: 'Spectral (Gazette de Paris Serif)',
    nameEn: 'Spectral (Parisian Gazette Serif)',
    cssFamily: 'var(--font-gazette)',
    previewSample: 'Cahiers de Paris',
  },
  {
    id: 'jakarta',
    nameId: 'Plus Jakarta Sans (Modern Bersih)',
    nameEn: 'Plus Jakarta Sans (Clean Modern)',
    cssFamily: 'var(--font-display)',
    previewSample: 'Clean Sans',
  },
  {
    id: 'mono',
    nameId: 'JetBrains Mono (Teknis Monospace)',
    nameEn: 'JetBrains Mono (Technical Mono)',
    cssFamily: 'var(--font-mono)',
    previewSample: 'dev_notes()',
  },
];

export function isValidHeroFont(val: unknown): val is HeroFontId {
  return typeof val === 'string' && HERO_FONT_OPTIONS.some((o) => o.id === val);
}

export function resolveHeroFontFamily(heroFont: HeroFontId | undefined, heroStyle: HeroStyleId): string {
  if (heroFont && heroFont !== 'auto') {
    const found = HERO_FONT_OPTIONS.find((f) => f.id === heroFont);
    if (found) return found.cssFamily;
  }

  switch (heroStyle) {
    case 'editorial-serif-boxed':
      return 'var(--font-fraunces)';
    case 'photo-overlay-editorial':
    case 'split-typography-art':
    case 'gradient-backdrop-search':
      return 'var(--font-outfit)';
    case 'minimalist-dark-statement':
      return 'var(--font-urbanist)';
    case 'typographic-poster-frame':
    case 'inline-media-doodle':
    case 'centered-stack':
      return 'var(--font-bricolage)';
    case 'bold-display-block':
      return 'var(--font-condensed)';
    case 'usa-university':
      return 'var(--font-collegiate)';
    case 'usa-church':
      return 'var(--font-chapel)';
    case 'usa-patriot-flag':
      return 'var(--font-patriot)';
    case 'kemerdekaan-indonesia':
      return 'var(--font-merdeka)';
    case 'vatican-city':
      return 'var(--font-vatican)';
    case 'france-revolution':
      return 'var(--font-revolution)';
    default:
      return 'var(--font-display)';
  }
}

export interface HeroStyleDefinition {
  id: HeroStyleId;
  nameId: string;
  nameEn: string;
  summaryId: string;
  summaryEn: string;
  tagId: string;
  tagEn: string;
  supportsHighlight: boolean;
  supportsPhoto: boolean;
}

export const HERO_STYLE_OPTIONS: HeroStyleDefinition[] = [
  {
    id: 'default',
    nameId: 'Standar Editorial (Default)',
    nameEn: 'Clean Editorial Default',
    summaryId: 'Susunan headline rata kiri yang bersih, ringan, dan fokus ke daftar tulisan.',
    summaryEn: 'Clean left-aligned headline focused directly on the reading feed.',
    tagId: 'Bawaan',
    tagEn: 'Default',
    supportsHighlight: false,
    supportsPhoto: false,
  },
  {
    id: 'editorial-serif-boxed',
    nameId: 'Editorial Serif + Boxed Keyword',
    nameEn: 'Editorial Serif + Boxed Keyword',
    summaryId:
      'Tipografi serif besar dan tegas, dengan frasa kunci dibingkai kotak tipis membulat berwarna aksen.',
    summaryEn:
      'Bold editorial serif headline with a rounded accent-bordered keyword box.',
    tagId: 'Majalah',
    tagEn: 'Editorial',
    supportsHighlight: true,
    supportsPhoto: false,
  },
  {
    id: 'photo-overlay-editorial',
    nameId: 'Photo-Overlay Editorial',
    nameEn: 'Photo-Overlay Editorial',
    summaryId:
      'Headline tebal di atas latar foto bernuansa editorial dengan scrim gelap transparan agar tetap kontras.',
    summaryEn:
      'Strong left-aligned headline laid over an editorial backdrop photo with contrast scrim.',
    tagId: 'Fotografi',
    tagEn: 'Photo',
    supportsHighlight: false,
    supportsPhoto: true,
  },
  {
    id: 'split-typography-art',
    nameId: 'Split Typography + Organic/Geometric Art',
    nameEn: 'Split Typography + Organic/Geometric Art',
    summaryId:
      'Teks rata kiri berjarak rapat dipadukan elemen ilustrasi geometris-organik yang mengikuti palet warna.',
    summaryEn:
      'Tight-leading left headline paired with palette-harmonized organic geometric artwork.',
    tagId: '2 Kolom',
    tagEn: 'Split',
    supportsHighlight: true,
    supportsPhoto: false,
  },
  {
    id: 'minimalist-dark-statement',
    nameId: 'High-Contrast Minimalist Dark Statement',
    nameEn: 'High-Contrast Minimalist Dark Statement',
    summaryId:
      'Latar gelap kontras tinggi dengan variasi ketebalan huruf reguler dan tebal untuk ritme baca yang tajam.',
    summaryEn:
      'High-contrast dark canvas contrasting light and bold weights for crisp reading rhythm.',
    tagId: 'Kontras Tinggi',
    tagEn: 'Minimal Dark',
    supportsHighlight: true,
    supportsPhoto: false,
  },
  {
    id: 'typographic-poster-frame',
    nameId: 'Typographic Poster Frame',
    nameEn: 'Typographic Poster Frame',
    summaryId:
      'Tipografi sans-serif padat dan besar di dalam bingkai garis 1px dengan ruang kosong yang lega.',
    summaryEn:
      'Dense modern sans display typography framed in a crisp 1px poster border with generous whitespace.',
    tagId: 'Poster 1px',
    tagEn: 'Poster',
    supportsHighlight: true,
    supportsPhoto: false,
  },
  {
    id: 'inline-media-doodle',
    nameId: 'Inline Media & Doodle Accent',
    nameEn: 'Inline Media & Doodle Accent',
    summaryId:
      'Kalimat besar disisipi emblem visual sejajar baris serta garis/panah sketsa di bawah kata pilihan.',
    summaryEn:
      'Large headline with an inline graphic emblem and expressive hand-drawn doodle underline.',
    tagId: 'Ekspresif',
    tagEn: 'Doodle',
    supportsHighlight: true,
    supportsPhoto: false,
  },
  {
    id: 'centered-stack',
    nameId: 'Centered Stack',
    nameEn: 'Centered Stack',
    summaryId:
      'Susunan simetris rata tengah vertikal: badge info di atas, headline bertumpuk, dan deskripsi di bawah.',
    summaryEn:
      'Balanced vertical centered composition from small top badge to stacked headline and lead copy.',
    tagId: 'Simetris',
    tagEn: 'Centered',
    supportsHighlight: true,
    supportsPhoto: false,
  },
  {
    id: 'gradient-backdrop-search',
    nameId: 'Gradient Backdrop + Search Context',
    nameEn: 'Gradient Backdrop + Search Context',
    summaryId:
      'Latar gradasi lembut dari warna primer & sekunder yang menyatu dengan bilah pencarian tulisan di bawahnya.',
    summaryEn:
      'Soft harmonized gradient backdrop seamlessly uniting the headline with the search & filter bar below.',
    tagId: 'Gradasi + Cari',
    tagEn: 'Gradient',
    supportsHighlight: false,
    supportsPhoto: false,
  },
  {
    id: 'bold-display-block',
    nameId: 'Bold Display Block',
    nameEn: 'Bold Display Block',
    summaryId:
      'Huruf kapital tebal bertumpuk dalam beberapa baris pendek dengan aksen warna sekunder yang kuat.',
    summaryEn:
      'Heavy uppercase display lines stacked into punchy visual blocks accented by the secondary palette.',
    tagId: 'Display Kapital',
    tagEn: 'Display',
    supportsHighlight: true,
    supportsPhoto: false,
  },
  {
    id: 'usa-university',
    nameId: 'USA University (Collegiate & Ivy)',
    nameEn: 'USA University (Collegiate & Ivy)',
    summaryId:
      'Nuansa kampus Amerika Serikat klasik: lencana perisai akademik, font Varsity Graduate, garis bingkai ganda, dan kartu Campus Dispatch.',
    summaryEn:
      'Classic American collegiate layout with academic shield crest, Varsity Graduate display type, double-rule frame, and Campus Dispatch index.',
    tagId: 'Kampus USA',
    tagEn: 'Collegiate',
    supportsHighlight: true,
    supportsPhoto: false,
  },
  {
    id: 'usa-church',
    nameId: 'USA Church (Sanctuary & Heritage)',
    nameEn: 'USA Church (Sanctuary & Heritage)',
    summaryId:
      'Nuansa gereja Amerika klasik: mahkota lengkung sanctuary, tipografi monumental Cinzel & Cormorant Garamond, serta panel Sunday Bulletin.',
    summaryEn:
      'Timeless American church sanctuary aesthetic featuring a Gothic arch crest, Cinzel & Cormorant Garamond typography, and Sunday Bulletin strip.',
    tagId: 'Gereja USA',
    tagEn: 'Sanctuary',
    supportsHighlight: true,
    supportsPhoto: false,
  },
  {
    id: 'usa-patriot-flag',
    nameId: 'USA Patriot Flag (Stars & Stripes)',
    nameEn: 'USA Patriot Flag (Stars & Stripes)',
    summaryId:
      'Tema bendera patriot Amerika: kanton bintang biru navy, garis merah-putih ikonik, tipografi tegas Oswald & Merriweather, serta kartu Union Dispatch.',
    summaryEn:
      'American Stars & Stripes design featuring a starred Union navy canton, crimson-and-white stripes, bold Oswald & Merriweather type, and Union Dispatch.',
    tagId: 'Patriot USA',
    tagEn: 'Stars & Stripes',
    supportsHighlight: true,
    supportsPhoto: false,
  },
  {
    id: 'kemerdekaan-indonesia',
    nameId: 'Kemerdekaan Indonesia (Merah Putih)',
    nameEn: 'Indonesia Independence (Merah Putih)',
    summaryId:
      'Semangat 17 Agustus Nusantara: pita Sang Saka Merah Putih, aksen bintang emas Garuda, tipografi Bebas Neue & Lora Proklamasi, dan panel Lembaran Nusantara.',
    summaryEn:
      'Indonesian Merah Putih heritage theme featuring the dual-band red-and-white flag ribbon, golden star accent, Bebas Neue & Lora type, and Lembaran Nusantara.',
    tagId: 'Merah Putih',
    tagEn: 'Merdeka',
    supportsHighlight: true,
    supportsPhoto: false,
  },
  {
    id: 'vatican-city',
    nameId: 'Vatican City (Papal Gold & White)',
    nameEn: 'Vatican City (Papal Gold & White)',
    summaryId:
      'Nuansa Vatikan & Perpustakaan Apostolik: pita kuning-putih kepausan, lambang kunci bersilang, tipografi Cinzel Decorative & EB Garamond, serta panel Codex.',
    summaryEn:
      'Vatican Apostolic Library aesthetic with Papal gold-and-white flag banner, crossed-keys crest, Cinzel Decorative & EB Garamond type, and Codex index.',
    tagId: 'Vatikan',
    tagEn: 'Vatican',
    supportsHighlight: true,
    supportsPhoto: false,
  },
  {
    id: 'france-revolution',
    nameId: 'France Revolution (Tricolore 1789)',
    nameEn: 'France Revolution (Tricolore 1789)',
    summaryId:
      'Gaya pamflet & surat kabar Revolusi Prancis 1789: pita Tricolore Bleu-Blanc-Rouge, emblem Cocarde, tipografi Bodoni Moda & Spectral, serta Gazette de Paris.',
    summaryEn:
      '1789 French Revolution broadsheet design with Bleu-Blanc-Rouge Tricolore ribbon, cockade emblem, Bodoni Moda & Spectral type, and Gazette de Paris.',
    tagId: 'Prancis 1789',
    tagEn: 'Tricolore',
    supportsHighlight: true,
    supportsPhoto: false,
  },
];

export function isValidHeroStyle(val: unknown): val is HeroStyleId {
  return typeof val === 'string' && HERO_STYLE_OPTIONS.some((o) => o.id === val);
}

export function normalizeHexColor(val: string | undefined | null): string | null {
  const raw = String(val || '').trim();
  if (!raw) return null;
  const match = raw.match(/^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  if (!match) return null;
  const hex = match[1];
  if (hex.length === 3) {
    return `#${hex[0]}${hex[0]}${hex[1]}${hex[1]}${hex[2]}${hex[2]}`.toLowerCase();
  }
  return `#${hex}`.toLowerCase();
}

interface Rgb {
  r: number;
  g: number;
  b: number;
}

interface Hsl {
  h: number;
  s: number;
  l: number;
}

function hexToRgb(hex: string): Rgb {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return {
    r: (n >> 16) & 255,
    g: (n >> 8) & 255,
    b: n & 255,
  };
}

function rgbToHex({ r, g, b }: Rgb): string {
  const toHex = (c: number) => Math.max(0, Math.min(255, Math.round(c))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function rgbToHsl({ r, g, b }: Rgb): Hsl {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }

  return { h: h * 360, s: s * 100, l: l * 100 };
}

function hslToRgb({ h, s, l }: Hsl): Rgb {
  const hn = (((h % 360) + 360) % 360) / 360;
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;

  if (sn === 0) {
    const v = Math.round(ln * 255);
    return { r: v, g: v, b: v };
  }

  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };

  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;
  return {
    r: Math.round(hue2rgb(p, q, hn + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, hn) * 255),
    b: Math.round(hue2rgb(p, q, hn - 1 / 3) * 255),
  };
}

function hslToHex(hsl: Hsl): string {
  return rgbToHex(hslToRgb(hsl));
}

function getRelativeLuminance(rgb: Rgb): number {
  const channel = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const lumA = getRelativeLuminance(hexToRgb(hexA));
  const lumB = getRelativeLuminance(hexToRgb(hexB));
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

function rgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function adjustHexForContrast(
  fgHex: string,
  bgHex: string,
  minRatio = 4.6,
  preferLighter?: boolean
): { hex: string; adjusted: boolean } {
  if (getContrastRatio(fgHex, bgHex) >= minRatio) {
    return { hex: fgHex, adjusted: false };
  }

  const bgLum = getRelativeLuminance(hexToRgb(bgHex));
  const goLighter = preferLighter ?? bgLum < 0.45;
  const hsl = rgbToHsl(hexToRgb(fgHex));

  let candidate = fgHex;
  for (let step = 1; step <= 24; step++) {
    const nextL = goLighter
      ? Math.min(96, hsl.l + step * 3.5)
      : Math.max(12, hsl.l - step * 3.5);
    candidate = hslToHex({ h: hsl.h, s: Math.max(hsl.s, 45), l: nextL });
    if (getContrastRatio(candidate, bgHex) >= minRatio) {
      return { hex: candidate, adjusted: true };
    }
  }

  return {
    hex: goLighter ? '#f8fafc' : '#0f172a',
    adjusted: true,
  };
}

const PALETTE_PRIMARY_HEX: Record<ThemePaletteId, { primary: string; secondary?: string }> = {
  professional: { primary: '#2563eb' },
  geeky: { primary: '#059669' },
  macho: { primary: '#c2410c' },
  feminist: { primary: '#be185d' },
  modern: { primary: '#4f46e5' },
  youthful: { primary: '#0d9488' },
  'somewhere-in-time': { primary: '#c82828', secondary: '#e66423' },
  'seventh-son': { primary: '#1d4b8f', secondary: '#d92b2b' },
  powerslave: { primary: '#1e408a', secondary: '#b87d3b' },
  'live-after-death': { primary: '#3b2854', secondary: '#8ce043' },
  'the-trooper': { primary: '#c92127', secondary: '#eab338' },
  'final-frontier': { primary: '#2b6777', secondary: '#d92b2b' },
  'dance-of-death': { primary: '#7a1922', secondary: '#c84b63' },
};

export interface HarmonizedHeroPalette {
  primary: string;
  secondary: string;
  primaryText: string;
  secondaryText: string;
  highlightBg: string;
  highlightBorder: string;
  highlightText: string;
  subtleSurface: string;
  subtleBorder: string;
  gradientBackdrop: string;
  vividMeshBackdrop: string;
  vividPrimaryDeep: string;
  vividSecondaryDeep: string;
  onPrimaryText: string;
  onSecondaryText: string;
  darkSurfaceAccent: string;
  darkSurfaceSecondary: string;
  isManualOverride: boolean;
  contrastAdjusted: boolean;
  primaryContrastRatio: number;
  secondaryContrastRatio: number;
}

export function generateHarmonizedHeroPalette(
  paletteId: ThemePaletteId,
  bgMode: ThemeBackgroundMode,
  manualPrimaryOverride?: string
): HarmonizedHeroPalette {
  const def = THEME_PALETTES.find((p) => p.id === paletteId) || THEME_PALETTES[0];
  const preset = PALETTE_PRIMARY_HEX[paletteId] || PALETTE_PRIMARY_HEX.professional;
  const overrideHex = normalizeHexColor(manualPrimaryOverride);
  const isManualOverride = Boolean(overrideHex);

  const primary = overrideHex || preset.primary;
  const primaryHsl = rgbToHsl(hexToRgb(primary));

  // Generate secondary color automatically if not explicitly paired in palette or if overridden
  let secondary: string;
  if (!overrideHex && preset.secondary) {
    secondary = preset.secondary;
  } else {
    // Harmonious analogous-accent hue shift (+32deg, balanced saturation & lightness)
    const shiftedHue = (primaryHsl.h + (primaryHsl.h > 190 && primaryHsl.h < 270 ? -34 : 34) + 360) % 360;
    const balancedSat = Math.max(48, Math.min(82, primaryHsl.s || 65));
    const balancedLight = bgMode === 'dark' ? Math.max(54, Math.min(68, primaryHsl.l + 8)) : Math.max(40, Math.min(54, primaryHsl.l));
    secondary = hslToHex({ h: shiftedHue, s: balancedSat, l: balancedLight });
  }

  const canvasHex = bgMode === 'dark' ? def.darkCanvas : def.lightCanvas;
  const primaryAdj = adjustHexForContrast(primary, canvasHex, 4.5, bgMode === 'dark');
  const secondaryAdj = adjustHexForContrast(secondary, canvasHex, 4.5, bgMode === 'dark');

  const highlightBg = rgba(secondary, bgMode === 'dark' ? 0.2 : 0.11);
  const highlightBorder = rgba(secondary, bgMode === 'dark' ? 0.52 : 0.36);
  const highlightText = secondaryAdj.hex;

  const subtleSurface = rgba(primary, bgMode === 'dark' ? 0.14 : 0.06);
  const subtleBorder = rgba(primary, bgMode === 'dark' ? 0.36 : 0.22);

  const gradientBackdrop =
    bgMode === 'dark'
      ? `linear-gradient(135deg, ${rgba(primary, 0.24)} 0%, ${rgba(secondary, 0.16)} 52%, ${rgba(def.darkCanvas, 0.92)} 100%)`
      : `linear-gradient(135deg, ${rgba(primary, 0.11)} 0%, ${rgba(secondary, 0.09)} 54%, rgba(255, 255, 255, 0.94) 100%)`;

  const onPrimaryText = getContrastRatio('#ffffff', primary) >= 4.5 ? '#ffffff' : '#0f172a';
  const onSecondaryText = getContrastRatio('#ffffff', secondary) >= 4.5 ? '#ffffff' : '#0f172a';

  // Deep saturated tones for crisp white typography on vivid mesh & bold block backdrops
  const secondaryHsl = rgbToHsl(hexToRgb(secondary));
  const vividPrimaryDeep = hslToHex({
    h: primaryHsl.h,
    s: Math.max(58, Math.min(88, primaryHsl.s || 70)),
    l: Math.max(24, Math.min(36, primaryHsl.l)),
  });
  const vividSecondaryDeep = hslToHex({
    h: secondaryHsl.h,
    s: Math.max(60, Math.min(88, secondaryHsl.s || 72)),
    l: Math.max(26, Math.min(40, secondaryHsl.l)),
  });
  const vividTertiaryDeep = hslToHex({
    h: (primaryHsl.h + 195) % 360,
    s: 68,
    l: 22,
  });

  const vividMeshBackdrop = [
    `radial-gradient(circle at 18% 22%, ${rgba(primary, 0.88)} 0%, transparent 52%)`,
    `radial-gradient(circle at 76% 30%, ${rgba(secondary, 0.86)} 0%, transparent 56%)`,
    `radial-gradient(circle at 86% 85%, ${rgba(vividTertiaryDeep, 0.92)} 0%, transparent 50%)`,
    `linear-gradient(135deg, ${vividTertiaryDeep} 0%, ${vividPrimaryDeep} 48%, ${vividSecondaryDeep} 100%)`,
  ].join(', ');

  // Dedicated high-contrast bright accents for always-dark hero styles (e.g. Minimalist Dark Statement / Photo-Overlay)
  const darkSurfaceAccent = adjustHexForContrast(primary, '#0b1120', 4.6, true).hex;
  const darkSurfaceSecondary = adjustHexForContrast(secondary, '#0b1120', 4.6, true).hex;

  return {
    primary,
    secondary,
    primaryText: primaryAdj.hex,
    secondaryText: secondaryAdj.hex,
    highlightBg,
    highlightBorder,
    highlightText,
    subtleSurface,
    subtleBorder,
    gradientBackdrop,
    vividMeshBackdrop,
    vividPrimaryDeep,
    vividSecondaryDeep,
    onPrimaryText,
    onSecondaryText,
    darkSurfaceAccent,
    darkSurfaceSecondary,
    isManualOverride,
    contrastAdjusted: primaryAdj.adjusted || secondaryAdj.adjusted,
    primaryContrastRatio: Number(getContrastRatio(primaryAdj.hex, canvasHex).toFixed(1)),
    secondaryContrastRatio: Number(getContrastRatio(secondaryAdj.hex, canvasHex).toFixed(1)),
  };
}

export interface HeroHighlightSplit {
  before: string;
  keyword: string;
  after: string;
}

/**
 * Memisahkan kalimat hero menjadi bagian sebelum, frasa yang disorot, dan sesudah
 * tanpa mengubah urutan baca alami untuk Googlebot dan pembaca layar.
 */
export function splitHeroHighlight(headline: string, customHighlight?: string): HeroHighlightSplit {
  const cleanTitle = (headline || '').trim();
  if (!cleanTitle) {
    return { before: '', keyword: '', after: '' };
  }

  const target = (customHighlight || '').trim();
  if (target) {
    const idx = cleanTitle.toLowerCase().indexOf(target.toLowerCase());
    if (idx !== -1) {
      return {
        before: cleanTitle.slice(0, idx),
        keyword: cleanTitle.slice(idx, idx + target.length),
        after: cleanTitle.slice(idx + target.length),
      };
    }
  }

  // Fallback otomatis: pilih 1–2 kata terakhir yang bermakna
  const words = cleanTitle.split(/\s+/).filter(Boolean);
  if (words.length <= 1) {
    return { before: '', keyword: cleanTitle, after: '' };
  }
  const takeCount = words.length >= 4 ? 2 : 1;
  const splitIdx = words.length - takeCount;
  const before = `${words.slice(0, splitIdx).join(' ')} `;
  const keyword = words.slice(splitIdx).join(' ');
  return { before, keyword, after: '' };
}

export function splitBoldDisplayLines(headline: string, maxLines = 3): string[] {
  const words = (headline || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  if (words.length <= 2) return words;

  const targetLines = Math.min(maxLines, words.length);
  const perLine = Math.ceil(words.length / targetLines);
  const lines: string[] = [];
  for (let i = 0; i < words.length; i += perLine) {
    lines.push(words.slice(i, i + perLine).join(' '));
  }
  return lines;
}

export interface ParentMenuTabColor {
  bg: string;
  hoverBg: string;
  text: string;
  mutedText: string;
  iconBg: string;
  border: string;
  activeIndicator: string;
}

export interface ParentMenuPaletteSet {
  notes: ParentMenuTabColor;
  editor: ParentMenuTabColor;
  stats: ParentMenuTabColor;
  settings: ParentMenuTabColor;
}

function getHueDistance(hexA: string, hexB: string): number {
  const hslA = rgbToHsl(hexToRgb(hexA));
  const hslB = rgbToHsl(hexToRgb(hexB));
  const diff = Math.abs(hslA.h - hslB.h);
  return Math.min(diff, 360 - diff);
}

function isDistinctFromExisting(candidateHex: string, existing: string[]): boolean {
  const hsl = rgbToHsl(hexToRgb(candidateHex));
  return existing.every((other) => {
    const otherHsl = rgbToHsl(hexToRgb(other));
    const hueDiff = getHueDistance(candidateHex, other);
    const lightDiff = Math.abs(hsl.l - otherHsl.l);
    return hueDiff >= 26 || lightDiff >= 20;
  });
}

function finalizeParentMenuColor(rawHex: string, bgMode: ThemeBackgroundMode): ParentMenuTabColor {
  const hsl = rgbToHsl(hexToRgb(rawHex));

  // Avoid extreme washed-out whites or pitch blacks that disappear against canvas
  let bg = rawHex;
  if (hsl.l > 80) {
    bg = hslToHex({ h: hsl.h, s: Math.max(hsl.s, 45), l: 44 });
  } else if (hsl.l < 14) {
    bg = hslToHex({ h: hsl.h, s: Math.max(hsl.s, 28), l: bgMode === 'dark' ? 24 : 20 });
  }

  // Prefer crisp white ink when contrast is strong, otherwise dark slate ink for bright gold/lime tones
  const whiteRatio = getContrastRatio('#ffffff', bg);
  const darkRatio = getContrastRatio('#0f172a', bg);
  let text = '#ffffff';
  if (whiteRatio < 4.5) {
    if (darkRatio >= 4.8) {
      text = '#0f172a';
    } else {
      bg = hslToHex({ h: hsl.h, s: Math.max(hsl.s, 48), l: 34 });
      text = '#ffffff';
    }
  }

  const tunedHsl = rgbToHsl(hexToRgb(bg));
  const hoverBg = hslToHex({
    h: tunedHsl.h,
    s: tunedHsl.s,
    l: text === '#ffffff' ? Math.min(54, tunedHsl.l + 5) : Math.max(40, tunedHsl.l - 6),
  });

  return {
    bg,
    hoverBg,
    text,
    mutedText: text === '#ffffff' ? 'rgba(255, 255, 255, 0.84)' : 'rgba(15, 23, 42, 0.78)',
    iconBg: text === '#ffffff' ? 'rgba(255, 255, 255, 0.16)' : 'rgba(15, 23, 42, 0.12)',
    border:
      bgMode === 'dark'
        ? 'rgba(255, 255, 255, 0.18)'
        : text === '#ffffff'
        ? 'rgba(15, 23, 42, 0.12)'
        : 'rgba(15, 23, 42, 0.18)',
    activeIndicator: text === '#ffffff' ? '#ffffff' : '#0f172a',
  };
}

export function buildParentMenuPaletteColors(
  paletteId: ThemePaletteId,
  bgMode: ThemeBackgroundMode,
  manualPrimaryOverride?: string
): ParentMenuPaletteSet {
  const def = THEME_PALETTES.find((p) => p.id === paletteId) || THEME_PALETTES[0];
  const harmonized = generateHarmonizedHeroPalette(paletteId, bgMode, manualPrimaryOverride);
  const primaryHsl = rgbToHsl(hexToRgb(harmonized.primary));

  // Slot 1 (Daftar Catatan): primary color from active palette
  const slot1Raw = harmonized.primary;

  // Pick chromatic candidates from palette definition (ignoring pure white/near-black canvas entries)
  const chromaticPool = def.colors
    .map((c) => normalizeHexColor(c))
    .filter((c): c is string => {
      if (!c) return false;
      const hsl = rgbToHsl(hexToRgb(c));
      return hsl.l >= 16 && hsl.l <= 82 && hsl.s >= 14;
    });

  // Slot 2 (Editor Tulis): secondary color or distinct chromatic color from palette
  let slot2Raw = harmonized.secondary;
  if (!isDistinctFromExisting(slot2Raw, [slot1Raw])) {
    const poolPick = chromaticPool.find((c) => isDistinctFromExisting(c, [slot1Raw]));
    slot2Raw =
      poolPick ||
      hslToHex({
        h: (primaryHsl.h + 44) % 360,
        s: Math.max(54, Math.min(82, primaryHsl.s || 65)),
        l: bgMode === 'dark' ? 42 : 38,
      });
  }

  // Slot 3 (Statistik): third distinct chromatic color from palette or harmonious split-complement
  const poolSlot3 = chromaticPool.find((c) => isDistinctFromExisting(c, [slot1Raw, slot2Raw]));
  const slot3Raw =
    poolSlot3 ||
    hslToHex({
      h: (primaryHsl.h + 150) % 360,
      s: Math.max(52, Math.min(76, primaryHsl.s || 64)),
      l: bgMode === 'dark' ? 38 : 34,
    });

  // Slot 4 (Tampilan & Config): deep signature anchor color from palette
  const deepPoolPick = def.colors
    .map((c) => normalizeHexColor(c))
    .find((c): c is string => {
      if (!c) return false;
      const hsl = rgbToHsl(hexToRgb(c));
      return hsl.l >= 12 && hsl.l <= 34 && isDistinctFromExisting(c, [slot1Raw, slot2Raw, slot3Raw]);
    });

  const slot4Raw =
    deepPoolPick ||
    hslToHex({
      h: (primaryHsl.h + 215) % 360,
      s: Math.max(30, Math.min(54, (primaryHsl.s || 50) * 0.65)),
      l: bgMode === 'dark' ? 27 : 22,
    });

  return {
    notes: finalizeParentMenuColor(slot1Raw, bgMode),
    editor: finalizeParentMenuColor(slot2Raw, bgMode),
    stats: finalizeParentMenuColor(slot3Raw, bgMode),
    settings: finalizeParentMenuColor(slot4Raw, bgMode),
  };
}

