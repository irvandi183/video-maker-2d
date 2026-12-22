import {loadFont as loadMontserrat} from '@remotion/google-fonts/Montserrat';

const montserrat = loadMontserrat('normal', {weights: ['600'], subsets: ['latin']});

/** Recap videos: the pictures carry the colour, so the stage stays neutral. */
export const recap = {
  colors: {
    /** Seen only beside a centred portrait picture. */
    stage: '#000000',
    /** Placeholder panels of a layout draft, one tint per panel. */
    placeholders: ['#3A4A5A', '#5A4A3A', '#46543F'],
    label: '#F4F1EA',
  },
  fonts: {label: montserrat.fontFamily},
} as const;
