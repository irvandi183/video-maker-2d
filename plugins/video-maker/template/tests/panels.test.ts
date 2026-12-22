import {describe, expect, test} from 'vitest';
import {type PanelLayout, panelCount, panelRects, type Rect} from '../src/lib/panels';

const W = 1920;
const H = 1080;
const right = (r: Rect): number => r.x + r.w;
const bottom = (r: Rect): number => r.y + r.h;
const overlaps = (a: Rect, b: Rect): boolean => a.x < right(b) && b.x < right(a) && a.y < bottom(b) && b.y < bottom(a);

describe('panelRects', () => {
  const layouts: PanelLayout[] = ['center', 'fill', 'split2', 'split3', 'stack2', 'stack3', 'bento'];

  test.each(layouts)('%s returns panelCount rects inside the stage without overlap', (layout) => {
    const rects = panelRects(layout, W, H);
    expect(rects).toHaveLength(panelCount(layout));
    for (const r of rects) {
      expect(r.x).toBeGreaterThanOrEqual(0);
      expect(r.y).toBeGreaterThanOrEqual(0);
      expect(right(r)).toBeLessThanOrEqual(W);
      expect(bottom(r)).toBeLessThanOrEqual(H);
    }
    rects.forEach((a, i) => rects.slice(i + 1).forEach((b) => expect(overlaps(a, b)).toBe(false)));
  });

  test('fill covers the stage', () => {
    expect(panelRects('fill', W, H)).toEqual([{x: 0, y: 0, w: W, h: H}]);
  });

  test('center is a full-height 9:16 panel in the middle', () => {
    const [r] = panelRects('center', W, H);
    expect(r).toEqual({x: 656, y: 0, w: 608, h: 1080});
  });

  test.each(['split2', 'split3', 'stack2', 'stack3', 'bento'] as const)('%s tiles the whole stage edge to edge by default', (layout) => {
    const rects = panelRects(layout, W, H);
    expect(rects.reduce((sum, r) => sum + r.w * r.h, 0)).toBe(W * H);
  });

  test('split3 columns are equal and end flush', () => {
    const rects = panelRects('split3', W, H);
    expect(rects.map((r) => r.w)).toEqual([640, 640, 640]);
    expect(right(rects[2])).toBe(W);
  });

  test('stack3 bands are equal on a portrait stage and end flush', () => {
    const rects = panelRects('stack3', 1080, 1920);
    expect(rects.map((r) => [r.w, r.h])).toEqual([[1080, 640], [1080, 640], [1080, 640]]);
    expect(bottom(rects[2])).toBe(1920);
  });

  test('bento stacks two wide cells right of a 9:16 panel', () => {
    const [tall, top, low] = panelRects('bento', W, H);
    expect(tall).toEqual({x: 0, y: 0, w: 608, h: H});
    expect(top.x).toBe(608);
    expect(top.w).toBeGreaterThan(top.h);
    expect(bottom(low)).toBe(H);
    expect(low.y).toBe(bottom(top));
  });

  test('margin and gap inset the panels', () => {
    const [a, b, c3] = panelRects('split3', W, H, {margin: 24, gap: 24});
    expect(a.x).toBe(24);
    expect(b.x - right(a)).toBe(24);
    expect(right(c3)).toBe(W - 24);
    expect(a.y).toBe(24);
  });

  test('split2 halves the stage', () => {
    const [a, b] = panelRects('split2', W, H);
    expect(a).toEqual({x: 0, y: 0, w: 960, h: H});
    expect(b).toEqual({x: 960, y: 0, w: 960, h: H});
  });
});
