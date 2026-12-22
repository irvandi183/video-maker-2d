/**
 * Preset `flat-travel`: flat vector + line-art on cream paper.
 * Style S1 colours (see references/styles.md in the video-maker skill).
 * Sizes are expressed at the 1280px reference width; scale with `px()` from src/lib/layout.
 */
export const flatTravel = {
  colors: {
    paper: '#FDF9EF',
    coral: '#FC4F4E',
    coralSoft: '#EB5352',
    navy: '#2B3E5F',
    navyDeep: '#203F5E',
    screen: '#31435F',
    cloudBack: '#E2E6EA',
    cloudFront: '#F4F1F4',
    cloudShade: '#E7E1EA',
    phoneBody: '#FBF1E5',
    groundShadow: '#E5DBC5',
    planeBody: '#E8EEF8',
    planeShadow: 'rgba(43, 62, 95, 0.16)',
    white: '#FFFFFF',
  },
  stroke: {
    base: 3,
    dash: 6,
    gap: 6,
  },
  layout: {
    referenceWidth: 1280,
    groundRatio: 560 / 720,
  },
} as const;

export type FlatTravelTheme = typeof flatTravel;
