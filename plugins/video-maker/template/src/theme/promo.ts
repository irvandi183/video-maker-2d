/**
 * Preset `promo`: bright Indonesian retail-promo look (big stickers, hang tags).
 * Brand colours are placeholders — override via props.
 */
export const promo = {
  colors: {
    brand: '#1F7A3A',
    brandDark: '#0F5A29',
    accent: '#FFD400',
    alert: '#E53935',
    orange: '#E8742C',
    ink: '#16181D',
    inkSoft: '#4A515C',
    paper: '#F4F1EA',
    white: '#FFFFFF',
    navy: '#0D1A3A',
    navyScrim: 'rgba(13, 26, 58, 0.86)',
    string: '#C62828',
    shadow: 'rgba(0, 0, 0, 0.28)',
    shadowSoft: 'rgba(0, 0, 0, 0.16)',
    sheen: 'rgba(255, 255, 255, 0.55)',
    glass: 'rgba(255, 255, 255, 0.18)',
  },
  /** Placeholder "footage" tones (warm room, cool bath, kitchen, living, exterior). */
  placeholders: [
    ['#EAD7C0', '#A7805F'],
    ['#E3F0F3', '#7EA3AE'],
    ['#EFE6D6', '#9C8E74'],
    ['#ECE3D5', '#8F7F6A'],
    ['#A9D3EF', '#6E9F5B'],
  ],
  radius: {card: 28, panel: 40, pill: 999},
  shadow: '0 24px 48px rgba(0, 0, 0, 0.28)',
  shadowSoft: '0 12px 28px rgba(0, 0, 0, 0.18)',
} as const;

export type PromoTheme = typeof promo;
