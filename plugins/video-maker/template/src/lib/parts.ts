/**
 * Per-element export for editable CapCut drafts: every sticker, caption block, transition and SFX is
 * its own clip. Parts that overlap in time need separate tracks, assigned here per lane.
 * Self-contained (no imports) for Node type stripping.
 */

export interface PartSpan {
  id: string;
  /** Group of tracks this part belongs to (e.g. "sticker", "caption", "sfx"). */
  lane: string;
  /** Global start frame. */
  from: number;
  /** Length in frames. */
  duration: number;
}

export interface TrackedSpan extends PartSpan {
  /** Track name, `<lane>-<n>` (1-based). */
  track: string;
}

/** Greedy interval colouring per lane, in start order; the result keeps the input order. */
export function assignTracks(spans: readonly PartSpan[]): TrackedSpan[] {
  const ids = new Set<string>();
  for (const s of spans) {
    if (ids.has(s.id)) {
      throw new Error(`duplicate part id "${s.id}"`);
    }
    ids.add(s.id);
    if (!(s.duration > 0)) {
      throw new Error(`part ${s.id}: duration must be > 0`);
    }
    if (s.from < 0) {
      throw new Error(`part ${s.id}: from must be ≥ 0`);
    }
  }
  const order = [...spans].sort((a, b) => a.from - b.from || a.id.localeCompare(b.id));
  const freeAt = new Map<string, number[]>();
  const trackOf = new Map<string, string>();
  for (const s of order) {
    const ends = freeAt.get(s.lane) ?? [];
    const index = ends.findIndex((end) => end <= s.from);
    const slot = index >= 0 ? index : ends.length;
    const next = [...ends];
    next[slot] = s.from + s.duration;
    freeAt.set(s.lane, next);
    trackOf.set(s.id, `${s.lane}-${slot + 1}`);
  }
  return spans.map((s) => ({...s, track: trackOf.get(s.id) ?? `${s.lane}-1`}));
}

export function toSeconds(frames: number, fps: number): number {
  return Math.round((frames / fps) * 1000) / 1000;
}

/**
 * Seconds for a clip given in frames. Both edges are rounded to the millisecond and the duration is
 * their difference, so a clip ending at frame N and the next one starting at N meet exactly
 * (CapCut/VectCutAPI rejects overlapping segments, even by a fraction of a millisecond).
 */
export function frameSpan(from: number, duration: number, fps: number): {start: number; duration: number} {
  const start = toSeconds(from, fps);
  const end = toSeconds(from + duration, fps);
  return {start, duration: Math.round((end - start) * 1000) / 1000};
}
