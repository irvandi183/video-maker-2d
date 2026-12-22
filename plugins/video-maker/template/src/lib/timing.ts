export type EasingFn = (t: number) => number;

const identity: EasingFn = (t) => t;

/** Seconds → whole frames. */
export function sec(seconds: number, fps: number): number {
  return Math.round(seconds * fps);
}

/** Clamp a number into [min, max]. */
export function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Eased 0→1 progress of a beat that starts at `start` and lasts `duration` frames.
 * Before the beat: 0. After: 1. Zero/negative duration acts as a step at `start`.
 */
export function progress(
  frame: number,
  start: number,
  duration: number,
  easing: EasingFn = identity,
): number {
  if (duration <= 0) {
    return frame >= start ? 1 : 0;
  }
  return easing(clamp((frame - start) / duration));
}

/** Start frame for item `index` in a staggered group. */
export function stagger(index: number, step: number, base = 0): number {
  return base + index * step;
}

/** Linear mix between a and b. */
export function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Minimum hold (frames) so a text of this length can be read: 0.3s + 0.06s per character. */
export function readHoldFrames(text: string, fps: number): number {
  return Math.ceil((0.3 + 0.06 * text.length) * fps);
}
