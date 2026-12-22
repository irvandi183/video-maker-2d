import {loadFont} from '@remotion/google-fonts/Figtree';

/**
 * Display font for stickers, headlines and captions (styles S1, S3, S5, S6 and the promo templates).
 * Figtree is a free Google Font (OFL) with weights 300–900 and italics, so it renders anywhere
 * without extra files. To use your own licensed font instead, load it here with `FontFace`
 * from `public/fonts/` and keep the export names: every component reads them.
 */
const figtree = loadFont('normal', {weights: ['300', '400', '500', '600', '700', '800', '900'], subsets: ['latin']});
loadFont('italic', {weights: ['300', '700', '900'], subsets: ['latin']});

export const DISPLAY_FONT = figtree.fontFamily;

export const displayWeights = {
  light: 300,
  regular: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
  extrabold: 800,
  black: 900,
} as const;
