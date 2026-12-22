import {clamp} from './timing';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface StackOptions {
  /** Space reserved at the top (title) in px. */
  header: number;
  /** Space reserved at the bottom (CTA/captions) in px. */
  footer: number;
  /** Side margin in px. */
  margin: number;
  /** Gap between panels in px. */
  gap: number;
}

/** `count` equal panels stacked vertically between header and footer. */
export function stackedPanels(width: number, height: number, count: number, opts: StackOptions): Rect[] {
  if (count <= 0) {
    return [];
  }
  const usable = height - opts.header - opts.footer - opts.gap * (count - 1);
  const panelHeight = Math.max(0, usable / count);
  const panelWidth = Math.max(0, width - opts.margin * 2);
  return Array.from({length: count}, (_, i) => ({
    x: opts.margin,
    y: opts.header + i * (panelHeight + opts.gap),
    width: panelWidth,
    height: panelHeight,
  }));
}

/** Row-major grid of `cols × rows` tiles inside `padding`, separated by `gap`. */
export function gridTiles(width: number, height: number, cols: number, rows: number, gap: number, padding: number): Rect[] {
  if (cols <= 0 || rows <= 0) {
    return [];
  }
  const tileW = (width - padding * 2 - gap * (cols - 1)) / cols;
  const tileH = (height - padding * 2 - gap * (rows - 1)) / rows;
  const tiles: Rect[] = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      tiles.push({x: padding + c * (tileW + gap), y: padding + r * (tileH + gap), width: tileW, height: tileH});
    }
  }
  return tiles;
}

/** Linear blend between two rects (used to grow a tile to full screen). */
export function lerpRect(from: Rect, to: Rect, t: number): Rect {
  const k = clamp(t);
  return {
    x: from.x + (to.x - from.x) * k,
    y: from.y + (to.y - from.y) * k,
    width: from.width + (to.width - from.width) * k,
    height: from.height + (to.height - from.height) * k,
  };
}

/**
 * clip-path polygon for the right-hand side of a diagonal split.
 * The divider runs from `topPct` (at the top edge) to `bottomPct` (at the bottom edge);
 * `reveal` 0→1 slides it in from the right edge.
 */
export function diagonalClip(topPct: number, bottomPct: number, reveal: number): string {
  const k = clamp(reveal);
  const top = 100 - (100 - topPct) * k;
  const bottom = 100 - (100 - bottomPct) * k;
  return `polygon(${top.toFixed(2)}% 0%, 100% 0%, 100% 100%, ${bottom.toFixed(2)}% 100%)`;
}

/** Item `i` of a list, cycling when the list is shorter than needed. Throws on an empty list. */
export function cycle<T>(items: readonly T[], i: number): T {
  if (items.length === 0) {
    throw new Error('cycle() needs at least one item');
  }
  return items[((i % items.length) + items.length) % items.length];
}
