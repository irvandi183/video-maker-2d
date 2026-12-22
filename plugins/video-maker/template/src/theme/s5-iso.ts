import {DISPLAY_FONT, displayWeights} from './display-font';

/**
 * Style S5 (isometric): app-illustration look. Soft pastel solids, each with top / left / right shades lit from
 * the upper left, white floating cards with soft shadows, and one tangerine accent reserved for key info
 * (step numbers, leader dots, the current caption word, the CTA). Starter theme: add project solids with
 * `shades()` instead of writing hex in scenes.
 */
export interface Shades {
  top: string;
  left: string;
  right: string;
}

export const shades = (top: string, left: string, right: string): Shades => ({top, left, right});

export const iso = {
  colors: {
    bgTop: '#E3EAF6',
    bgBottom: '#F6F2EC',
    bgGlow: '#FFFFFF',
    bgGlowClear: 'rgba(255, 255, 255, 0)',
    ink: '#1D2742',
    inkSoft: '#66718A',
    inkFaint: '#A3ACBF',
    white: '#FFFFFF',
    accent: '#FF6A3D',
    accentSoft: '#FFE3D8',
    card: '#FFFFFF',
    cardEdge: 'rgba(29, 39, 66, 0.07)',
    tileTeal: '#DDF3F0',
    tileSand: '#F8EBDD',
    tileMint: '#E2F4E6',
    shadow: 'rgba(29, 39, 66, 0.16)',
    shadowSoft: 'rgba(29, 39, 66, 0.08)',
    leader: '#9AA4B8',
    faceShade: 'rgba(29, 39, 66, 0.10)',
    grass: shades('#C3E6C8', '#A2D2AC', '#8BC197'),
    soil: shades('#F0DAC0', '#E8CBA8', '#D6B38E'),
    wall: shades('#FFFFFF', '#F2F4F9', '#D9DFEA'),
    roof: shades('#5E6E96', '#4C5B82', '#3F4C6F'),
    glass: shades('#CFE4F7', '#A9CCEE', '#86B1DC'),
    door: '#E9B98C',
    wood: shades('#E4C29C', '#CDA57C', '#B78C64'),
    foliage: shades('#B5E0BC', '#93CC9F', '#79B788'),
    paving: shades('#EEF0F4', '#DCE0E8', '#C9CFDB'),
    water: shades('#CDE9FA', '#A6D5F2', '#7FBDE6'),
    pipe: shades('#E7EBF2', '#C9D0DC', '#AAB3C3'),
    sparkle: '#FFFFFF',
  },
  font: {family: DISPLAY_FONT, weight: displayWeights},
  /** Text sizes in px at 1080×1920. */
  size: {kicker: 44, label: 40, caption: 52},
  radius: {card: 34, tile: 22, pill: 999},
  stroke: {edge: 1.6, leader: 3, leaderDash: [2, 11] as const, pipe: 14},
  shadow: {
    card: '0 22px 44px rgba(29, 39, 66, 0.14), 0 4px 10px rgba(29, 39, 66, 0.06)',
    pill: '0 12px 28px rgba(29, 39, 66, 0.12)',
    accentGlow: '0 10px 24px rgba(255, 106, 61, 0.35)',
  },
} as const;

export type IsoTheme = typeof iso;
