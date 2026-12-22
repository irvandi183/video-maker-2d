import {clamp} from './timing';

/** FNV-1a + murmur3 finalizer: seeds that differ in one character land far apart (0 ≤ x < 1). */
function hash01(seed: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 0x100000000;
}

/**
 * "Decoder" number reveal: every digit of `final` spins through random digits, then the digits lock one by
 * one from the left as `progress` goes 0 → 1. Non-digits ('.', '>', '%') never change. `tick` picks the random
 * digits (pass e.g. floor(frame / 2) so they change every other frame); `seed` keeps each number different.
 */
export function scrambleText(final: string, progress: number, tick: number, seed: string): string {
  const digits = [...final].filter((ch) => ch >= '0' && ch <= '9').length;
  const locked = Math.floor(clamp(progress) * digits + 1e-9);
  let seen = 0;
  return [...final]
    .map((ch, i) => {
      if (ch < '0' || ch > '9') {
        return ch;
      }
      seen += 1;
      if (seen <= locked) {
        return ch;
      }
      return String(Math.floor(hash01(`${seed}:${i}:${tick}`) * 10));
    })
    .join('');
}
