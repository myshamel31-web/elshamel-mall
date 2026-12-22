import type {StoreImageKey, StoreThemeKey} from '../types/mall.ts';
import mallHeroImg from '../assets/images/mall_hero_showcase_1796793057922.jpg';
import hosamImg from '../assets/images/store_hosam_market_1796793057367.jpg';
import conceptImg from '../assets/images/store_modern_concept_1796793057999.jpg';
import roseHijabImg from '../assets/images/store_rose_hijab.jpeg';
import roseBoutiqueImg from '../assets/images/store_rose_boutique_1796793057625.jpg';

export interface StoreThemeTokens {
  key: StoreThemeKey;
  label: string;
  swatchHex: string;
  primaryBg: string;
  primaryHoverBg: string;
  primaryText: string;
  softBg: string;
  softBorder: string;
  ringClass: string;
}

export const STORE_THEMES: Record<StoreThemeKey, StoreThemeTokens> = {
  emerald: {
    key: 'emerald',
    label: 'أخضر زمردي',
    swatchHex: '#047857',
    primaryBg: 'bg-emerald-700',
    primaryHoverBg: 'hover:bg-emerald-800',
    primaryText: 'text-emerald-700',
    softBg: 'bg-emerald-50/70',
    softBorder: 'border-emerald-200',
    ringClass: 'focus-visible:ring-emerald-600',
  },
  rose: {
    key: 'rose',
    label: 'وردي أنيق',
    swatchHex: '#BE123C',
    primaryBg: 'bg-rose-700',
    primaryHoverBg: 'hover:bg-rose-800',
    primaryText: 'text-rose-700',
    softBg: 'bg-rose-50/70',
    softBorder: 'border-rose-200',
    ringClass: 'focus-visible:ring-rose-600',
  },
  slate: {
    key: 'slate',
    label: 'فحمي عصري',
    swatchHex: '#0F172A',
    primaryBg: 'bg-slate-900',
    primaryHoverBg: 'hover:bg-slate-800',
    primaryText: 'text-slate-900',
    softBg: 'bg-slate-100',
    softBorder: 'border-slate-300',
    ringClass: 'focus-visible:ring-slate-700',
  },
  amber: {
    key: 'amber',
    label: 'عنبر دافئ',
    swatchHex: '#B45309',
    primaryBg: 'bg-amber-700',
    primaryHoverBg: 'hover:bg-amber-800',
    primaryText: 'text-amber-700',
    softBg: 'bg-amber-50/70',
    softBorder: 'border-amber-200',
    ringClass: 'focus-visible:ring-amber-600',
  },
  indigo: {
    key: 'indigo',
    label: 'نيلي عصري',
    swatchHex: '#4338CA',
    primaryBg: 'bg-indigo-700',
    primaryHoverBg: 'hover:bg-indigo-800',
    primaryText: 'text-indigo-700',
    softBg: 'bg-indigo-50/70',
    softBorder: 'border-indigo-200',
    ringClass: 'focus-visible:ring-indigo-600',
  },
  teal: {
    key: 'teal',
    label: 'أزرق مخضر',
    swatchHex: '#0F766E',
    primaryBg: 'bg-teal-700',
    primaryHoverBg: 'hover:bg-teal-800',
    primaryText: 'text-teal-700',
    softBg: 'bg-teal-50/70',
    softBorder: 'border-teal-200',
    ringClass: 'focus-visible:ring-teal-600',
  },
};

export const MALL_HERO_IMAGE = mallHeroImg;

export const STORE_IMAGES: Record<StoreImageKey, string> = {
  hosam: hosamImg,
  rose: roseHijabImg,
  concept: conceptImg,
  rose_lingerie: roseBoutiqueImg,
};
export function getStoreTheme(key?: StoreThemeKey): StoreThemeTokens {
  if (key && STORE_THEMES[key]) return STORE_THEMES[key];
  return STORE_THEMES.slate;
}

export function getStoreImage(key?: StoreImageKey): string {
  if (key && STORE_IMAGES[key]) return STORE_IMAGES[key];
  return STORE_IMAGES.concept;
}
