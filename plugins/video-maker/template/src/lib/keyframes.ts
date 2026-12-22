import {clamp, type EasingFn} from './timing';

/** A pose at a frame: any number of channels (x, y, zoom…), same length in every key. */
export interface Key {
  at: number;
  v: readonly number[];
}

/**
 * Value of every channel at `frame`, easing between neighbouring keys (holds before the first key and
 * after the last). Keys must be in time order with equal channel counts.
 */
export function tween(frame: number, keys: readonly Key[], easing: EasingFn = (t) => t): number[] {
  const first = keys[0];
  if (!first) {
    throw new Error('tween needs at least one key');
  }
  for (let i = 1; i < keys.length; i++) {
    if (keys[i].at < keys[i - 1].at) {
      throw new Error(`keys out of order at index ${i}`);
    }
    if (keys[i].v.length !== first.v.length) {
      throw new Error(`key ${i} has ${keys[i].v.length} channels, expected ${first.v.length}`);
    }
  }
  if (frame <= first.at) {
    return [...first.v];
  }
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1];
    const b = keys[i];
    if (frame <= b.at) {
      const span = b.at - a.at;
      const t = span > 0 ? easing(clamp((frame - a.at) / span)) : 1;
      return a.v.map((value, k) => value + (b.v[k] - value) * t);
    }
  }
  return [...keys[keys.length - 1].v];
}
