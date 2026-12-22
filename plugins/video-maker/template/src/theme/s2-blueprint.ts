import {loadFont} from '@remotion/google-fonts/IBMPlexMono';
import {DISPLAY_FONT, displayWeights} from './display-font';

/**
 * Style S2 (blueprint): engineering sheet. Deep blue paper with a fine grid, white and light-cyan line art
 * that draws on (`DrawPath`), hatching for cut sections, and one safety-orange accent reserved for stamps
 * and key words. IBM Plex Mono (Google, OFL) for labels and captions, the display font for headlines.
 * Starter theme: extend `colors` per project (materials, ground) instead of writing hex in scenes.
 */
const plexMono = loadFont('normal', {weights: ['400', '500', '600', '700'], subsets: ['latin']});

export const blueprint = {
  colors: {
    paper: '#0E3A66',
    paperGlow: '#175494',
    paperEdge: '#072443',
    gridMinor: 'rgba(150, 205, 255, 0.09)',
    gridMajor: 'rgba(150, 205, 255, 0.22)',
    line: '#F4F9FF',
    lineDim: 'rgba(226, 241, 255, 0.62)',
    lineFaint: 'rgba(226, 241, 255, 0.3)',
    cyan: '#8FE6FF',
    cyanDim: 'rgba(143, 230, 255, 0.55)',
    cyanFaint: 'rgba(143, 230, 255, 0.28)',
    hatch: 'rgba(196, 228, 255, 0.42)',
    hatchFaint: 'rgba(196, 228, 255, 0.15)',
    accent: '#FF8A1F',
    accentWash: 'rgba(255, 138, 31, 0.16)',
    card: 'rgba(9, 40, 74, 0.88)',
    glow: 'rgba(143, 230, 255, 0.85)',
    shadow: 'rgba(2, 16, 34, 0.55)',
    noise: 'rgba(255, 255, 255, 0.05)',
    /** Pure white for SVG luminance masks. */
    mask: '#FFFFFF',
  },
  fonts: {mono: plexMono.fontFamily, display: DISPLAY_FONT},
  weights: {
    mono: {regular: 400, medium: 500, semibold: 600, bold: 700},
    display: displayWeights,
  },
  /** Text sizes in px at 1080×1920 (max 3 per screen + the stamp accent). */
  size: {hero: 200, step: 168, sub: 100, label: 44, detail: 28, stamp: 64},
  stroke: {hair: 1.5, thin: 2.5, line: 3.5, heavy: 5, wall: 6},
  /** Monospace advance in em (IBM Plex Mono = 0.6), for typewriter widths. */
  monoAdvance: 0.6,
} as const;

export type BlueprintTheme = typeof blueprint;
