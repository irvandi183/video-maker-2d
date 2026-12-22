import {loadFont as loadCaveat} from '@remotion/google-fonts/Caveat';
import {loadFont as loadMarker} from '@remotion/google-fonts/PermanentMarker';

/**
 * Style S4 (doodle): whiteboard / marker explainer. Black marker + blue + green, highlighter yellow as the
 * one accent for key words. Permanent Marker for headlines and step labels, Caveat Bold for notes and
 * captions (both Google, OFL). Lines "boil" (re-jitter every few frames) so the drawing feels hand-made.
 */
const marker = loadMarker('normal', {weights: ['400'], subsets: ['latin']});
const caveat = loadCaveat('normal', {weights: ['700'], subsets: ['latin']});

export const doodle = {
  colors: {
    board: '#F6F1E6',
    boardLight: '#FBF8F1',
    vignette: 'rgba(104, 82, 50, 0.22)',
    ghost: 'rgba(52, 46, 38, 0.04)',
    ink: '#1D1B19',
    inkSoft: 'rgba(29, 27, 25, 0.34)',
    inkFaint: 'rgba(29, 27, 25, 0.16)',
    blue: '#2A69D1',
    blueFill: 'rgba(42, 105, 209, 0.17)',
    green: '#25935A',
    greenFill: 'rgba(37, 147, 90, 0.22)',
    highlight: 'rgba(255, 222, 46, 0.82)',
    eraserBody: '#FFFDF8',
    eraserFelt: '#4A4640',
  },
  fonts: {
    marker: marker.fontFamily,
    hand: caveat.fontFamily,
  },
  weights: {marker: 400, hand: 700},
  /** Three text sizes per screen at most (px on 1080×1920). */
  type: {hero: 200, big: 176, mid: 84, label: 64, note: 68},
  stroke: {bold: 9, regular: 6, fine: 4, hatch: 3, highlighter: 1},
  /** Line boil: re-jitter strokes every `step` frames by up to `amount` px. */
  boil: {step: 4, amount: 1.1},
} as const;

export type DoodleTheme = typeof doodle;
