/** Screen positions of 3D points, written by Blender (`npm run blender -- anchors`), so labels can follow objects. */

export interface AnchorSheet {
  /** Frame of the first entry in every track. */
  start: number;
  /** Anchor name → [x, y] in full-size pixels, one entry per frame. */
  points: Record<string, number[][]>;
}

export interface ScreenPoint {
  x: number;
  y: number;
}

/** Position of `name` at `frame`; before and after the track it holds the first and last position. */
export function anchorAt(sheet: AnchorSheet, name: string, frame: number): ScreenPoint {
  const track = sheet.points[name];
  if (!track?.length) {
    throw new Error(`No 3D anchor "${name}". Known: ${Object.keys(sheet.points).join(', ') || 'none'}`);
  }
  const index = Math.max(0, Math.min(track.length - 1, Math.round(frame) - sheet.start));
  const [x = 0, y = 0] = track[index] ?? [];
  return {x, y};
}
