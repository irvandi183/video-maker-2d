/**
 * Rough prosody metrics so VO "flatness" can be compared without listening.
 * Autocorrelation pitch tracker — good for relative comparisons between takes, not absolute truth.
 * Self-contained (no imports) for Node type stripping.
 */

export interface ProsodyStats {
  /** Standard deviation of pitch in semitones around the median. */
  pitchSd: number;
  /** 5th–95th percentile pitch range in semitones. */
  pitchRange: number;
  voicedFrames: number;
}

export interface F0Options {
  minHz?: number;
  maxHz?: number;
  frameSeconds?: number;
  hopSeconds?: number;
  /** Frames quieter than this share of overall RMS are treated as unvoiced. */
  energyGate?: number;
  /** Minimum normalized autocorrelation peak to accept a pitch. */
  clarity?: number;
}

function rms(samples: Float32Array, start = 0, end = samples.length): number {
  let sum = 0;
  for (let i = start; i < end; i += 1) {
    sum += samples[i] * samples[i];
  }
  return Math.sqrt(sum / Math.max(1, end - start));
}

function framePitch(samples: Float32Array, start: number, length: number, minLag: number, maxLag: number, clarity: number): number | null {
  let mean = 0;
  for (let i = 0; i < length; i += 1) {
    mean += samples[start + i];
  }
  mean /= length;
  const centered = (i: number): number => samples[start + i] - mean;
  let energy = 0;
  for (let i = 0; i < length; i += 1) {
    energy += centered(i) * centered(i);
  }
  if (energy <= 0) {
    return null;
  }
  let bestLag = -1;
  let best = -Infinity;
  for (let lag = minLag; lag <= maxLag; lag += 1) {
    let acc = 0;
    for (let i = 0; i + lag < length; i += 1) {
      acc += centered(i) * centered(i + lag);
    }
    if (acc > best) {
      best = acc;
      bestLag = lag;
    }
  }
  return bestLag > 0 && best / energy > clarity ? bestLag : null;
}

/** Fundamental frequency (Hz) of each voiced frame. */
export function estimateF0Track(samples: Float32Array, sampleRate: number, options: F0Options = {}): number[] {
  const {minHz = 75, maxHz = 400, frameSeconds = 0.04, hopSeconds = 0.01, energyGate = 0.5, clarity = 0.45} = options;
  const frame = Math.round(frameSeconds * sampleRate);
  const hop = Math.max(1, Math.round(hopSeconds * sampleRate));
  const minLag = Math.floor(sampleRate / maxHz);
  const maxLag = Math.min(frame - 1, Math.ceil(sampleRate / minHz));
  const gate = energyGate * rms(samples);
  const starts = Array.from({length: Math.max(0, Math.floor((samples.length - frame) / hop))}, (_, k) => k * hop);
  return starts
    .filter((start) => rms(samples, start, start + frame) >= gate)
    .map((start) => framePitch(samples, start, frame, minLag, maxLag, clarity))
    .filter((lag): lag is number => lag !== null)
    .map((lag) => sampleRate / lag);
}

function percentile(sorted: readonly number[], p: number): number {
  const index = (sorted.length - 1) * p;
  const lo = Math.floor(index);
  const hi = Math.ceil(index);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (index - lo);
}

/** Pitch variation in semitones. Empty input → zeros. */
export function semitoneStats(f0: readonly number[]): ProsodyStats {
  if (f0.length === 0) {
    return {pitchSd: 0, pitchRange: 0, voicedFrames: 0};
  }
  const sortedHz = [...f0].sort((a, b) => a - b);
  const median = percentile(sortedHz, 0.5);
  const semis = f0.map((hz) => 12 * Math.log2(hz / median));
  const mean = semis.reduce((s, v) => s + v, 0) / semis.length;
  const sd = Math.sqrt(semis.reduce((s, v) => s + (v - mean) ** 2, 0) / semis.length);
  const sortedSemis = [...semis].sort((a, b) => a - b);
  const range = percentile(sortedSemis, 0.95) - percentile(sortedSemis, 0.05);
  return {pitchSd: Math.round(sd * 100) / 100, pitchRange: Math.round(range * 100) / 100, voicedFrames: f0.length};
}
