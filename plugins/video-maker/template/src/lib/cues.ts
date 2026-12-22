/**
 * Index of the cue active at time `t`: the last cue whose start is ≤ t, or -1 before the first.
 * `starts` must be ascending (seconds or frames, any unit as long as `t` matches).
 */
export function activeCue(starts: readonly number[], t: number): number {
  let lo = 0;
  let hi = starts.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (starts[mid] <= t) {
      found = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return found;
}

/** Throws when cue starts are not strictly ascending (catches a typo in a hand-written caption list). */
export function assertAscending(starts: readonly number[], what: string): void {
  starts.forEach((s, i) => {
    if (i > 0 && !(s > starts[i - 1])) {
      throw new Error(`${what}: cue ${i} (${s}) does not come after cue ${i - 1} (${starts[i - 1]})`);
    }
  });
}
