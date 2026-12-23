import {DISPLAY_FONT, displayWeights} from './display-font';

/**
 * Style S8 (3D miniature): one model rendered by Blender, seen from a slow camera, with white cards and thin leader
 * lines on top. Labels stay quiet so the model does the talking; the accent marks what is new right now.
 */
export const miniature = {
  font: {family: DISPLAY_FONT, weight: displayWeights},
  colors: {
    ink: '#1F2530',
    inkSoft: '#4B5362',
    paper: '#FFFFFF',
    accent: '#C2552B',
    gold: '#F7C65A',
    backdrop: '#E4E1D9',
    shadow: '0 14px 34px rgba(20, 24, 33, 0.24)',
  },
  /** Text sizes in px at 1080×1920. */
  size: {kicker: 46, title: 116, step: 80, sub: 38, card: 40, cardSub: 28, caption: 50, button: 56},
} as const;
