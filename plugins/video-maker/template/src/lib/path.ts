import {getPointAtLength, getTangentAtLength} from '@remotion/paths';

export interface PathSample {
  x: number;
  y: number;
  /** Unit tangent (direction of travel). */
  tx: number;
  ty: number;
}

/** Point + tangent at a length along an SVG path. Throws on an unusable path instead of drawing garbage. */
export function samplePath(d: string, at: number): PathSample {
  const point = getPointAtLength(d, at);
  const tangent = getTangentAtLength(d, at);
  if (!point || !tangent) {
    throw new Error(`samplePath: cannot sample path at length ${at}: "${d.slice(0, 60)}"`);
  }
  return {x: point.x, y: point.y, tx: tangent.x, ty: tangent.y};
}

/** Direction of travel in degrees (0 = right, 90 = down). */
export function angleOf(sample: PathSample): number {
  return (Math.atan2(sample.ty, sample.tx) * 180) / Math.PI;
}
