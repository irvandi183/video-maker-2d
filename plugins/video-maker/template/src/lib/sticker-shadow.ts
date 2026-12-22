/**
 * CSS text-shadow builders for sticker lettering (outline ring + 3D drop) without -webkit-text-stroke,
 * whose miter joins spike on rounded display fonts.
 */

const fmt = (n: number): string => (Math.abs(n) < 0.005 ? '0' : n.toFixed(2));

/** `steps` hard shadows on a circle of `radius` around (dx, dy): reads as a solid outline ring. */
export function ringShadow(radius: number, color: string, steps = 24, dx = 0, dy = 0): string[] {
  if (radius <= 0 || steps < 1) {
    return [];
  }
  return Array.from({length: steps}, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    return `${fmt(dx + Math.cos(a) * radius)}px ${fmt(dy + Math.sin(a) * radius)}px 0 ${color}`;
  });
}

/** Hard copies stepping from (0, 0) to (depth, depth), about every 2 px: a diagonal 3D extrusion. */
export function extrudeShadow(depth: number, color: string): string[] {
  if (depth <= 0) {
    return [];
  }
  const steps = Math.max(1, Math.round(depth / 2));
  return Array.from({length: steps}, (_, i) => {
    const d = ((i + 1) / steps) * depth;
    return `${fmt(d)}px ${fmt(d)}px 0 ${color}`;
  });
}
