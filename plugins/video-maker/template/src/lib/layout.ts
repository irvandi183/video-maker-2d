/** Scale a size measured at the reference width to the current frame width. */
export function px(value: number, frameWidth: number, referenceWidth = 1280): number {
  return (value * frameWidth) / referenceWidth;
}

/** Wrap value into [min, max) — for looping drifts (clouds). */
export function wrap(value: number, min: number, max: number): number {
  const range = max - min;
  if (range <= 0) {
    return min;
  }
  return ((((value - min) % range) + range) % range) + min;
}

/** Make a string safe to use as an SVG/HTML id (React useId output contains ':' or '«'). */
export function safeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '');
}
