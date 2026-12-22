import {loadFont as loadDmSans} from '@remotion/google-fonts/DMSans';
import {loadFont as loadDmMono} from '@remotion/google-fonts/DMMono';
import {loadFont as loadInstrumentSerif} from '@remotion/google-fonts/InstrumentSerif';

/**
 * S7 "dark cinematic trailer": product/app trailer look (16:9):
 * near-black stage, blur-in kinetic type, one accent colour, floating UI in 3D.
 * Palette: warm near-black + one gold accent. Swap the accent per brand
 * (keep one accent only).
 */
const dmSans = loadDmSans('normal', {weights: ['300', '400', '500', '600', '700', '800'], subsets: ['latin']});
loadDmSans('italic', {weights: ['300', '500', '700', '800'], subsets: ['latin']});
const dmMono = loadDmMono('normal', {weights: ['400', '500'], subsets: ['latin']});
const serif = loadInstrumentSerif('italic', {weights: ['400'], subsets: ['latin']});

export const s7 = {
  colors: {
    bg: '#07080A',
    line: 'rgba(240, 216, 152, 0.14)',
    ink: '#ECEFEA',
    gold: '#C9A84C',
    goldLight: '#F0D898',
    goldDark: '#8B6B1A',
    urgent: '#FB923C',
    black: '#000000',
    glass: 'rgba(19, 21, 25, 0.78)',
    shadow: 'rgba(0, 0, 0, 0.55)',
    /** Brightest core of the light ribbons, glints and dust motes. */
    goldCore: '#FFF3CF',
    emberGlow: '#7C2D12',
    emberCore: '#FFE3C2',
  },
  gradients: {
    /** Accent words and the logo letters. */
    goldText: 'linear-gradient(100deg, #B8913A 0%, #F0D898 45%, #FFF3CF 55%, #C9A84C 100%)',
    /** Main words: light grey to white. */
    inkText: 'linear-gradient(180deg, #FFFFFF 0%, #D9DDD6 100%)',
    /** Light sweep across the logo / ticket. */
    sweep: 'linear-gradient(90deg, rgba(255,243,207,0) 0%, rgba(255,243,207,0.28) 50%, rgba(255,243,207,0) 100%)',
    /** Darkens the frame edges over the light field. */
    vignette: 'radial-gradient(ellipse 70% 65% at 50% 50%, rgba(7,8,10,0) 40%, rgba(7,8,10,0.85) 100%)',
  },
  fonts: {
    sans: dmSans.fontFamily,
    mono: dmMono.fontFamily,
    /** Editorial accent (variant "serif" only). */
    serif: serif.fontFamily,
  },
} as const;

export type S7Colors = typeof s7.colors;

/**
 * Typography treatments for S7 titles: strong weight contrast, bold + italic mixes, outline. Every word has
 * a role: base (plain), strong (key word, white), accent (gold key word); `big` is the single giant word.
 */
export type TypeVariant = 'v1' | 'bold' | 'italic' | 'outline' | 'serif';
export type WordRole = 'base' | 'strong' | 'accent' | 'big';

export interface WordLook {
  weight: number;
  italic: boolean;
  family: 'sans' | 'serif';
  fill: 'ink' | 'gold' | 'outlineGold' | 'outlineInk';
  /** Size multiplier (a serif reads smaller than DM Sans at the same size). */
  scale: number;
  tracking: number;
}

const look = (weight: number, fill: WordLook['fill'], extra: Partial<WordLook> = {}): WordLook => ({weight, italic: false, family: 'sans', fill, scale: 1, tracking: -0.02, ...extra});

export const TYPE_VARIANTS: Record<TypeVariant, {label: string; roles: Record<WordRole, WordLook>}> = {
  v1: {label: 'Polos', roles: {base: look(500, 'ink'), strong: look(500, 'ink'), accent: look(500, 'gold'), big: look(600, 'ink', {tracking: -0.035})}},
  bold: {
    label: 'A · Bold kontras',
    roles: {base: look(400, 'ink'), strong: look(800, 'ink', {tracking: -0.035}), accent: look(800, 'gold', {tracking: -0.035}), big: look(800, 'ink', {tracking: -0.045})},
  },
  italic: {
    label: 'B · Bold + italic',
    roles: {base: look(300, 'ink'), strong: look(700, 'ink', {tracking: -0.03}), accent: look(700, 'gold', {italic: true, tracking: -0.03}), big: look(800, 'ink', {italic: true, tracking: -0.04})},
  },
  outline: {
    label: 'C · Bold + outline',
    roles: {base: look(500, 'ink'), strong: look(800, 'ink', {tracking: -0.03}), accent: look(800, 'outlineGold', {tracking: -0.02}), big: look(800, 'outlineInk', {tracking: -0.03})},
  },
  serif: {
    label: 'D · Serif italic editorial',
    roles: {
      base: look(400, 'ink'),
      strong: look(700, 'ink', {tracking: -0.03}),
      accent: look(400, 'gold', {italic: true, family: 'serif', scale: 1.16, tracking: -0.01}),
      big: look(400, 'ink', {italic: true, family: 'serif', scale: 1.2, tracking: -0.01}),
    },
  },
};
