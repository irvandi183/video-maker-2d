import {loadFont as loadBody} from '@remotion/google-fonts/DMSans';
import {loadFont as loadTitle} from '@remotion/google-fonts/Fraunces';

/**
 * Starter theme for a video that follows the user's own reference (style code REF) instead of S1–S8.
 * Copy to src/theme/<slug>.ts and fill it from the analysis in docs/references/<slug>.md: sampled colours, the
 * closest Google fonts, and the timing measured frame by frame. Scenes read only this file, so a correction
 * from the user ("lebih hangat", "geraknya lebih cepat") is one edit. Keep the token names.
 */
const title = loadTitle('normal', {weights: ['600', '900'], subsets: ['latin']});
const body = loadBody('normal', {weights: ['400', '700'], subsets: ['latin']});

export const reference = {
  colors: {
    background: '#F3EBDD',
    surface: '#FFFFFF',
    ink: '#1F2A37',
    muted: '#6B7280',
    /** One accent, for the key information only. */
    accent: '#D9572B',
    onAccent: '#FFFFFF',
  },
  fonts: {title: title.fontFamily, body: body.fontFamily},
  weights: {title: 900, subtitle: 600, body: 400, strong: 700},
  /** Radius, outline and shadow give a reference much of its character: measure them too. */
  shape: {radius: 24, stroke: 0, shadow: '0 18px 40px rgba(31, 42, 55, 0.18)'},
  /** Seconds, measured on the reference; turn into frames with sec(). `ease` is a preset name of src/lib/easing.ts. */
  motion: {enter: 0.4, exit: 0.25, stagger: 0.08, cutEvery: 2.2, ease: 'outCubic'},
} as const;
