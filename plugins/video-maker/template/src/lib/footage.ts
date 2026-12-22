/**
 * Pure helpers for indexing a footage library (shots, sampling, quality heuristics).
 * Self-contained (no imports) for Node type stripping.
 */

export interface SceneFrame {
  t: number;
  score: number;
}

export interface ShotRange {
  start: number;
  end: number;
}

export interface ShotMetrics {
  /** Mean luma 0–255. */
  brightness: number;
  /** Mean edge-detect luma: higher = more fine detail / sharper. */
  detail: number;
  /** Mean frame-to-frame change score (0–1). */
  motion: number;
}

export type Orientation = 'portrait' | 'landscape' | 'square';

const round3 = (n: number): number => Math.round(n * 1000) / 1000;

/**
 * Split a clip into shots at frames whose scene-change score crosses the threshold.
 * Shots shorter than `minShot` seconds are merged into their neighbour.
 */
export function segmentShots(frames: readonly SceneFrame[], duration: number, threshold = 0.3, minShot = 0.6): ShotRange[] {
  if (duration <= 0) {
    return [];
  }
  const cuts = frames.filter((f) => f.score >= threshold && f.t > 0.05 && f.t < duration - 0.05).map((f) => f.t);
  const bounds = [0, ...cuts, duration];
  const ranges = bounds.slice(1).map((end, i) => ({start: bounds[i], end}));
  // A too-short range (flash/transition) is carried into the NEXT shot, so real cut points survive.
  // Only a short final range is merged backwards.
  const merged = ranges.reduce<{out: ShotRange[]; pendingStart: number | null}>(
    (acc, range, i) => {
      const start = acc.pendingStart ?? range.start;
      const isShort = range.end - start < minShot;
      const isLast = i === ranges.length - 1;
      if (isShort && !isLast) {
        return {out: acc.out, pendingStart: start};
      }
      if (isShort && isLast && acc.out.length > 0) {
        const prev = acc.out[acc.out.length - 1];
        return {out: [...acc.out.slice(0, -1), {start: prev.start, end: range.end}], pendingStart: null};
      }
      return {out: [...acc.out, {start, end: range.end}], pendingStart: null};
    },
    {out: [], pendingStart: null},
  ).out;
  return merged.map((r) => ({start: round3(r.start), end: round3(r.end)}));
}

/** Representative timestamps inside a shot: near start, middle, near end. */
export function sampleTimes(range: ShotRange): number[] {
  const duration = range.end - range.start;
  const edge = Math.min(0.15, duration / 4);
  return [range.start + edge, range.start + duration / 2, range.end - edge].map(round3);
}

/** Heuristic warning flags (tuned on 1080p phone/drone footage; treat as hints, not truth). */
export function shotFlags(metrics: ShotMetrics): string[] {
  return [
    metrics.brightness < 45 ? 'dark' : null,
    metrics.brightness > 210 ? 'overexposed' : null,
    metrics.detail < 4 ? 'soft' : null,
    metrics.motion < 0.002 ? 'static' : null,
    metrics.motion > 0.08 ? 'fast-motion' : null,
  ].filter((flag): flag is string => flag !== null);
}

/** 0–1 usability score: exposure + detail, minus a penalty for very fast motion. */
export function qualityScore(metrics: ShotMetrics): number {
  const exposure = 1 - Math.min(1, Math.abs(metrics.brightness - 125) / 125);
  const detail = Math.min(1, metrics.detail / 12);
  const motionPenalty = metrics.motion > 0.08 ? 0.25 : 0;
  return round3(Math.max(0, 0.5 * exposure + 0.5 * detail - motionPenalty));
}

/** Display orientation, accounting for rotation metadata from phones. */
export function orientationOf(width: number, height: number, rotation = 0): Orientation {
  const swapped = Math.abs(rotation) % 180 === 90;
  const w = swapped ? height : width;
  const h = swapped ? width : height;
  if (Math.abs(w - h) / Math.max(w, h) < 0.05) {
    return 'square';
  }
  return w > h ? 'landscape' : 'portrait';
}

/** Stable short id for a file version (FNV-1a over path|size|mtime). */
export function clipKey(path: string, size: number, mtimeMs: number): string {
  const input = `${path.toLowerCase()}|${size}|${Math.round(mtimeMs)}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

/** Parse ffmpeg `metadata=print` output into per-frame values for one key (`key=v` or `key:v`). */
export function parseMetadataValues(text: string, key: string): number[] {
  const pattern = new RegExp(`${key.replace(/\./g, '\\.')}[=:]\\s*([-\\d.]+)`, 'g');
  return [...text.matchAll(pattern)].map((m) => Number(m[1]));
}

export function mean(values: readonly number[]): number {
  return values.length === 0 ? 0 : values.reduce((s, v) => s + v, 0) / values.length;
}
