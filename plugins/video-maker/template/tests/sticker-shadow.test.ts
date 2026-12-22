import {describe, expect, it} from 'vitest';
import {extrudeShadow, ringShadow} from '../src/lib/sticker-shadow';

describe('ringShadow', () => {
  it('places every shadow on the circle around the offset', () => {
    const ring = ringShadow(10, '#fff', 8, 5, -3);
    expect(ring).toHaveLength(8);
    for (const s of ring) {
      const [x, y] = s.split(' ').map((v) => Number.parseFloat(v));
      expect(Math.hypot(x - 5, y + 3)).toBeCloseTo(10, 1);
      expect(s.endsWith(' 0 #fff')).toBe(true);
    }
  });

  it('starts at angle 0 and prints tiny values as 0', () => {
    expect(ringShadow(4, 'red', 4)[0]).toBe('4.00px 0px 0 red');
    expect(ringShadow(4, 'red', 4)[1]).toBe('0px 4.00px 0 red');
  });

  it('returns nothing for a zero radius or no steps', () => {
    expect(ringShadow(0, '#000')).toEqual([]);
    expect(ringShadow(5, '#000', 0)).toEqual([]);
  });
});

describe('extrudeShadow', () => {
  it('steps diagonally to the full depth', () => {
    const steps = extrudeShadow(8, '#111');
    expect(steps).toHaveLength(4);
    expect(steps[0]).toBe('2.00px 2.00px 0 #111');
    expect(steps.at(-1)).toBe('8.00px 8.00px 0 #111');
  });

  it('keeps at least one step for a shallow depth and none for zero', () => {
    expect(extrudeShadow(1, '#111')).toEqual(['1.00px 1.00px 0 #111']);
    expect(extrudeShadow(0, '#111')).toEqual([]);
  });
});
