/** Helpers for the paper-cutout look: low-frame-rate stepping and "boil" jitter. */

/** Hold each pose for `step` frames (step 3 at 30 fps = animation on threes, 10 drawings/s). */
export function stepFrame(frame: number, step: number): number {
  if (step <= 1) {
    return frame;
  }
  return Math.floor(frame / step) * step;
}

/** Deterministic 0–1 noise from a string (FNV-1a). Same seed → same value, so renders repeat. */
export function noise(seed: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0) / 0xffffffff;
}

export interface BoilPose {
  x: number;
  y: number;
  rotate: number;
}

/**
 * Small per-step wobble so held cutouts look hand-animated.
 * `amount` is the max offset in px; rotation is `amount × 0.4` degrees.
 */
export function boil(seed: string, frame: number, step: number, amount: number): BoilPose {
  const held = stepFrame(frame, step);
  const n = (k: string): number => noise(`${seed}:${held}:${k}`) * 2 - 1;
  return {x: n('x') * amount, y: n('y') * amount, rotate: n('r') * amount * 0.4};
}
