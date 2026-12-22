/**
 * Automatic colour correction for user footage (ffmpeg filter chain from measured frame stats).
 * Stats are 8-bit signalstats values: Y 0–255, U/V centred on 128, SATAVG ≈ 0–180.
 */
/** Self-contained (no imports): scripts run this file directly with Node type stripping. */
const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));

export interface FrameStats {
  yavg: number;
  ymin: number;
  ymax: number;
  uavg: number;
  vavg: number;
  satavg: number;
}

export type Look = 'natural' | 'warm' | 'night';

export interface GradeParams {
  /** eq gamma: > 1 lifts midtones. */
  gamma: number;
  contrast: number;
  saturation: number;
  /** colorbalance midtones, −1…1 (negative removes that colour). */
  red: number;
  blue: number;
  /** Shadow lift on the master curve (0 = off, 0.06 ≈ faces out of the dark without clipping lights). */
  lift: number;
  /** hqdn3d luma strength, 0 = off. */
  denoise: number;
  /** unsharp amount, 0 = off. */
  sharpen: number;
}

const LOOKS: Record<Look, {target: number; sat: number; warmth: number; lift: number; denoise: number; sharpen: number}> = {
  natural: {target: 118, sat: 1.08, warmth: 0, lift: 0.02, denoise: 0, sharpen: 0.3},
  warm: {target: 120, sat: 1.12, warmth: 0.05, lift: 0.03, denoise: 0, sharpen: 0.3},
  night: {target: 108, sat: 1.1, warmth: 0.04, lift: 0.07, denoise: 3, sharpen: 0.25},
};

const r3 = (v: number): number => Math.round(v * 1000) / 1000 || 0;

export function isLook(value: string): value is Look {
  return value in LOOKS;
}

/** Average of several frames' stats. Throws on an empty list. */
export function meanStats(frames: readonly FrameStats[]): FrameStats {
  if (frames.length === 0) {
    throw new Error('No frame stats to average');
  }
  const sum = (k: keyof FrameStats): number => frames.reduce((acc, f) => acc + f[k], 0) / frames.length;
  return {yavg: sum('yavg'), ymin: sum('ymin'), ymax: sum('ymax'), uavg: sum('uavg'), vavg: sum('vavg'), satavg: sum('satavg')};
}

/** Correction that moves mean exposure to the look's target, neutralises colour casts and applies the look. */
export function gradeFor(stats: FrameStats, look: Look): GradeParams {
  const L = LOOKS[look];
  const y = clamp(stats.yavg / 255, 0.02, 0.98);
  const t = L.target / 255;
  const gamma = clamp(Math.log(y) / Math.log(t), 0.75, 1.6);
  const range = stats.ymax - stats.ymin;
  // Never flatten: low-range footage gets more contrast, wide-range footage stays at 1.
  const contrast = clamp(1 + (200 - range) / 600, 1, 1.18);
  const lowSat = stats.satavg < 20 ? 0.1 : 0;
  const red = clamp((-(stats.vavg - 128) / 128) * 1.2 + L.warmth, -0.3, 0.3);
  const blue = clamp((-(stats.uavg - 128) / 128) * 1.2 - L.warmth, -0.3, 0.3);
  const dark = stats.yavg < 70 ? 1.5 : 0;
  return {gamma: r3(gamma), contrast: r3(contrast), saturation: r3(L.sat + lowSat), red: r3(red), blue: r3(blue), lift: L.lift, denoise: L.denoise + dark, sharpen: L.sharpen};
}

/** ffmpeg -vf chain (denoise → exposure/contrast/saturation → shadow lift → colour balance → sharpen). */
export function filterChain(p: GradeParams): string {
  const parts: string[] = [];
  if (p.denoise > 0) {
    parts.push(`hqdn3d=${p.denoise}:${r3(p.denoise * 0.75)}:${p.denoise * 2}:${r3(p.denoise * 1.5)}`);
  }
  parts.push(`eq=gamma=${p.gamma}:contrast=${p.contrast}:saturation=${p.saturation}`);
  if (p.lift > 0) {
    parts.push(`curves=master='0/0 0.25/${r3(0.25 + p.lift)} 0.6/${r3(0.6 + p.lift * 0.5)} 1/1'`);
  }
  if (p.red !== 0 || p.blue !== 0) {
    parts.push(`colorbalance=rm=${p.red}:bm=${p.blue}`);
  }
  if (p.sharpen > 0) {
    parts.push(`unsharp=5:5:${p.sharpen}:5:5:0`);
  }
  return parts.join(',');
}

const KEYS: Record<string, keyof FrameStats> = {YAVG: 'yavg', YMIN: 'ymin', YMAX: 'ymax', UAVG: 'uavg', VAVG: 'vavg', SATAVG: 'satavg'};

/** Parse `signalstats,metadata=print` output into one FrameStats per frame. */
export function parseSignalstats(text: string): FrameStats[] {
  const frames: FrameStats[] = [];
  let current: Partial<FrameStats> = {};
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith('frame:') && Object.keys(current).length > 0) {
      frames.push(current as FrameStats);
      current = {};
    }
    const m = /lavfi\.signalstats\.([A-Z]+)=([\d.]+)/.exec(line);
    if (m && KEYS[m[1]]) {
      current[KEYS[m[1]]] = Number(m[2]);
    }
  }
  if (Object.keys(current).length > 0) {
    frames.push(current as FrameStats);
  }
  return frames.filter((f) => Object.values(KEYS).every((k) => typeof f[k] === 'number'));
}
