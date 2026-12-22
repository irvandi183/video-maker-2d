import {loadFont} from '@remotion/google-fonts/Montserrat';

// Headline font of the flat-travel preset. Swap it here.
const montserrat = loadFont('normal', {
  weights: ['300', '400', '600', '700', '800'],
  subsets: ['latin'],
});

export const fonts = {
  display: montserrat.fontFamily,
} as const;

export const fontWeights = {
  light: 300,
  regular: 400,
  semibold: 600,
  bold: 700,
  extrabold: 800,
} as const;
