import {describe, expect, it} from 'vitest';
import {cycle, diagonalClip, gridTiles, lerpRect, stackedPanels} from '../src/lib/promo-layout';

describe('stackedPanels', () => {
  const opts = {header: 170, footer: 158, margin: 20, gap: 16};

  it('splits the space between header and footer into equal panels', () => {
    const panels = stackedPanels(1080, 1920, 3, opts);
    expect(panels).toHaveLength(3);
    expect(panels[0]).toEqual({x: 20, y: 170, width: 1040, height: 520});
    expect(panels[2].y + panels[2].height).toBeCloseTo(1920 - 158);
  });

  it('returns nothing for zero panels', () => {
    expect(stackedPanels(1080, 1920, 0, opts)).toEqual([]);
  });
});

describe('gridTiles', () => {
  it('lays out tiles row-major with gaps and padding', () => {
    const tiles = gridTiles(100, 100, 2, 2, 10, 5);
    expect(tiles).toHaveLength(4);
    expect(tiles[0]).toEqual({x: 5, y: 5, width: 40, height: 40});
    expect(tiles[3]).toEqual({x: 55, y: 55, width: 40, height: 40});
  });

  it('returns nothing for an empty grid', () => {
    expect(gridTiles(100, 100, 0, 3, 0, 0)).toEqual([]);
  });
});

describe('lerpRect', () => {
  it('blends and clamps', () => {
    const a = {x: 0, y: 0, width: 10, height: 10};
    const b = {x: 10, y: 20, width: 30, height: 50};
    expect(lerpRect(a, b, 0.5)).toEqual({x: 5, y: 10, width: 20, height: 30});
    expect(lerpRect(a, b, 2)).toEqual(b);
  });
});

describe('diagonalClip', () => {
  it('is fully off-screen at reveal 0 and at the divider at reveal 1', () => {
    expect(diagonalClip(62, 38, 0)).toBe('polygon(100.00% 0%, 100% 0%, 100% 100%, 100.00% 100%)');
    expect(diagonalClip(62, 38, 1)).toBe('polygon(62.00% 0%, 100% 0%, 100% 100%, 38.00% 100%)');
  });
});

describe('cycle', () => {
  it('wraps indices in both directions', () => {
    expect(cycle(['a', 'b', 'c'], 4)).toBe('b');
    expect(cycle(['a', 'b', 'c'], -1)).toBe('c');
  });

  it('throws on an empty list', () => {
    expect(() => cycle([], 0)).toThrow('at least one item');
  });
});
