import {random} from 'remotion';
import {clamp, mix} from './timing';

export interface TrailOptions {
  /** Number of dot slots along the whole path. */
  count: number;
  /** Visible trail length as a fraction of the path (0–1). */
  length: number;
  seed: string;
  minSize: number;
  maxSize: number;
  /** Max sideways scatter (px) reached at the tail. */
  spread: number;
}

export interface TrailDot {
  /** Position along the path (0–1). */
  t: number;
  /** 0 at the head, 1 at the end of the tail. */
  age: number;
  size: number;
  opacity: number;
  /** Perpendicular offset in px. */
  offset: number;
}

/**
 * Particles left behind an object travelling along a path. Dots are fixed in space
 * (seeded slots along the path) and fade/scatter with age, like a dotted smoke trail.
 */
export function trailDots(head: number, options: TrailOptions): TrailDot[] {
  const {count, length, seed, minSize, maxSize, spread} = options;
  if (count <= 0 || length <= 0) {
    return [];
  }
  return Array.from({length: count}, (_, i) => {
    const t = (i + random(`${seed}-pos-${i}`) * 0.8) / count;
    const age = (head - t) / length;
    const sizeJitter = 0.55 + 0.45 * random(`${seed}-size-${i}`);
    const side = random(`${seed}-side-${i}`) - 0.5;
    return {
      t,
      age,
      size: mix(maxSize, minSize, clamp(age)) * sizeJitter,
      opacity: (1 - clamp(age)) * (0.55 + 0.45 * random(`${seed}-alpha-${i}`)),
      offset: side * 2 * spread * (0.25 + 0.75 * clamp(age)),
    };
  }).filter((dot) => dot.age >= 0 && dot.age <= 1);
}
