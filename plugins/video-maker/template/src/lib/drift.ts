import {random} from 'remotion';

const TAU = Math.PI * 2;

/** `value` wrapped into [min, max). */
export function wrap(value: number, min: number, max: number): number {
  if (!(max > min)) {
    throw new Error(`wrap: empty range ${min}–${max}`);
  }
  const span = max - min;
  return ((((value - min) % span) + span) % span) + min;
}

export interface MoteSpec {
  seed: string;
  count: number;
  width: number;
  height: number;
  /** Rise speed of the nearest mote (px per frame); far motes rise slower (parallax). */
  rise: number;
  /** Off-screen band (px) a mote wraps through, so it never pops in on screen. */
  margin: number;
}

export interface MoteState {
  x: number;
  y: number;
  /** Radius (px); near motes are bigger. */
  r: number;
  /** 0 = far, 1 = near. */
  depth: number;
  /** 0–1, includes the twinkle. */
  alpha: number;
}

/** Floating dust/bokeh motes at `time` (frames): seeded, so every render and every part agrees. */
export function motesAt(time: number, spec: MoteSpec): MoteState[] {
  return Array.from({length: spec.count}, (_, i) => {
    const rnd = (key: string): number => random(`${spec.seed}-${i}-${key}`);
    const depth = rnd('z');
    const rise = spec.rise * (0.25 + 0.75 * depth);
    const y = wrap(rnd('y') * (spec.height + spec.margin * 2) - time * rise, -spec.margin, spec.height + spec.margin);
    const swayPeriod = 150 + rnd('sp') * 170;
    const x = rnd('x') * spec.width + Math.sin((time / swayPeriod + rnd('ph')) * TAU) * (12 + 30 * depth);
    const twinklePeriod = 45 + rnd('tp') * 70;
    const twinkle = 0.55 + 0.45 * Math.sin((time / twinklePeriod + rnd('tw')) * TAU);
    return {x, y, r: 1.6 + depth * depth * 7, depth, alpha: (0.25 + 0.55 * depth) * twinkle};
  });
}

/**
 * Dash offset that moves a glint along a path drawn with `pathLength={length}`: `speed` path units per frame
 * (negative = backwards), `phase` in path units.
 */
export function glintOffset(time: number, speed: number, length: number, phase = 0): number {
  return -wrap(time * speed + phase, 0, length);
}

/** Smooth back-and-forth value: amplitude × sin over `period` frames, shifted by `phase` (0–1 of a period). */
export function sway(time: number, amplitude: number, period: number, phase = 0): number {
  if (!(period > 0)) {
    throw new Error(`sway: period must be > 0 (got ${period})`);
  }
  return Math.sin((time / period + phase) * TAU) * amplitude;
}
