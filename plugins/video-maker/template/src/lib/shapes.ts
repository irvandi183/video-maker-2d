import {random} from 'remotion';

const round = (n: number): number => Number(n.toFixed(2));

export interface WavyLineOptions {
  x0: number;
  x1: number;
  y: number;
  /** Max vertical deviation in px. */
  amplitude: number;
  segments: number;
  seed: string;
}

/** Hand-drawn looking horizontal line (ground). Deterministic per seed. */
export function wavyLine(options: WavyLineOptions): string {
  const {x0, x1, y, amplitude, seed} = options;
  const count = Math.max(1, Math.floor(options.segments));
  const step = (x1 - x0) / count;
  const points = Array.from({length: count + 1}, (_, i) => ({
    x: round(x0 + i * step),
    y: round(y + (random(`${seed}-${i}`) - 0.5) * 2 * amplitude),
  }));
  const curves = points.slice(1).map((point, i) => {
    const prev = points[i];
    return `Q ${prev.x} ${prev.y} ${round((prev.x + point.x) / 2)} ${round((prev.y + point.y) / 2)}`;
  });
  const first = points[0];
  const last = points[points.length - 1];
  return [`M ${first.x} ${first.y}`, ...curves, `L ${last.x} ${last.y}`].join(' ');
}

/** Cloud outline in a 200×72 box: flat bottom, three bumps. */
export const CLOUD_PATH =
  'M20 70 H180 A20 20 0 0 0 180 30 A28 28 0 0 0 135 22 A40 40 0 0 0 62 26 A26 26 0 0 0 20 48 A11 11 0 0 0 20 70 Z';

export const CLOUD_BOX = {width: 200, height: 72} as const;
