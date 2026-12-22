/** Placeholder brand for demos. Real projects keep their own config in src/projects/<slug>/config.ts. */
export const demoConfig = {
  brandShort: 'trv',
  brandName: 'Your Travel App',
  tagline: 'Explore. Plan. Share.',
  headlineTop: 'Create your own',
  headlineBottom: 'Travel network',
} as const;

export type DemoProps = {
  /** CSS color, 'transparent' for alpha overlays, '#00FF00' for greenscreen. */
  background: string;
};
