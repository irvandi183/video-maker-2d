/**
 * Preset `cutout`: retro paper-cutout explainer (retro palette + earthy tones).
 * Motion is stepped "on threes" (`step`) for a hand-animated, low-frame-rate feel.
 */
export const cutout = {
  colors: {
    paper: '#EAE5CF',
    paperDark: '#D9D1B3',
    cream: '#FFF9EA',
    orange: '#DA6338',
    mustard: '#E8A02F',
    pink: '#EF84B8',
    ink: '#2E0B0B',
    teal: '#2F8F8A',
    check: '#2F8F5A',
    cross: '#C8372D',
    tape: 'rgba(255, 249, 234, 0.72)',
    shadow: 'rgba(46, 11, 11, 0.28)',
  },
  /** Hold each pose for this many frames (3 at 30 fps = 10 poses per second). */
  step: 3,
  /** Hard paper shadow offset in design px. */
  shadow: 8,
} as const;

export type CutoutTheme = typeof cutout;
