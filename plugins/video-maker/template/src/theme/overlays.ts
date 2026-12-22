/**
 * Preset `overlays`: clean overlays on footage (titles, lower thirds, captions).
 * Neutral by default — override `accent` per project via props.
 */
export const overlays = {
  colors: {
    panel: 'rgba(12, 18, 30, 0.82)',
    text: '#FFFFFF',
    textDim: 'rgba(255, 255, 255, 0.78)',
    accent: '#F2B544',
    captionOutline: 'rgba(0, 0, 0, 0.9)',
  },
  radius: {
    panel: 20,
  },
  shadow: '0 18px 44px rgba(0, 0, 0, 0.35)',
} as const;

export type OverlaysTheme = typeof overlays;
