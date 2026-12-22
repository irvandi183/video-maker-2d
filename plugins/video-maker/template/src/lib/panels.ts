/**
 * Panel geometry for multi-picture frames. On a landscape stage (16:9) portrait footage sits as tall 9:16
 * panels and landscape photos take the wide cells of a bento grid; on a portrait stage (9:16) landscape
 * pictures are stacked as bands. By default panels butt edge to edge and tile
 * the whole stage (black gaps between panels look unfinished); `margin`/`gap` inset them when a framed look is wanted.
 */
export type PanelLayout = 'center' | 'fill' | 'split2' | 'split3' | 'stack2' | 'stack3' | 'bento';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PanelSpacing {
  margin: number;
  gap: number;
}

export const DEFAULT_SPACING: PanelSpacing = {margin: 0, gap: 0};
const PORTRAIT = 9 / 16;

/** `n` equal columns across the stage; the last one absorbs rounding so the row ends flush. */
function columns(n: number, width: number, innerH: number, {margin: m, gap: g}: PanelSpacing): Rect[] {
  const w = Math.floor((width - 2 * m - (n - 1) * g) / n);
  return Array.from({length: n}, (_, i) => {
    const x = m + i * (w + g);
    return {x, y: m, w: i === n - 1 ? width - m - x : w, h: innerH};
  });
}

/** `n` equal bands down the stage; the last one absorbs rounding so the stack ends flush. */
function bands(n: number, width: number, height: number, {margin: m, gap: g}: PanelSpacing): Rect[] {
  const h = Math.floor((height - 2 * m - (n - 1) * g) / n);
  return Array.from({length: n}, (_, i) => {
    const y = m + i * (h + g);
    return {x: m, y, w: width - 2 * m, h: i === n - 1 ? height - m - y : h};
  });
}

/** Number of pictures a layout holds. */
export function panelCount(layout: PanelLayout): number {
  switch (layout) {
    case 'split2':
    case 'stack2':
      return 2;
    case 'split3':
    case 'stack3':
    case 'bento':
      return 3;
    default:
      return 1;
  }
}

/**
 * Panel rectangles in stage pixels, in fill order.
 * - center: one 9:16 panel, full height (like a phone photo placed on the stage)
 * - fill: the whole stage
 * - split2: two equal panels sharing the width
 * - split3: three equal panels sharing the width
 * - stack2 / stack3: equal bands sharing the height
 * - bento: one 9:16 panel on the left, two wide cells stacked on the right
 */
export function panelRects(layout: PanelLayout, width: number, height: number, spacing: PanelSpacing = DEFAULT_SPACING): Rect[] {
  const {margin: m, gap: g} = spacing;
  const innerH = height - 2 * m;
  /** Even width keeps a centred group symmetric. */
  const tallW = 2 * Math.round((innerH * PORTRAIT) / 2);
  switch (layout) {
    case 'fill':
      return [{x: 0, y: 0, w: width, h: height}];
    case 'center': {
      const w = Math.round(height * PORTRAIT);
      return [{x: Math.round((width - w) / 2), y: 0, w, h: height}];
    }
    case 'split2':
      return columns(2, width, innerH, spacing);
    case 'split3':
      return columns(3, width, innerH, spacing);
    case 'stack2':
      return bands(2, width, height, spacing);
    case 'stack3':
      return bands(3, width, height, spacing);
    case 'bento': {
      const rightX = m + tallW + g;
      const rightW = width - m - rightX;
      const cellH = Math.floor((innerH - g) / 2);
      return [
        {x: m, y: m, w: tallW, h: innerH},
        {x: rightX, y: m, w: rightW, h: cellH},
        {x: rightX, y: m + cellH + g, w: rightW, h: innerH - cellH - g},
      ];
    }
  }
}
