import {describe, expect, it} from 'vitest';
import {ease} from '../src/lib/easing';

describe('ease presets', () => {
  it.each(Object.entries(ease))('%s starts at 0 and ends near 1', (_name, fn) => {
    expect(fn(0)).toBeCloseTo(0, 5);
    expect(fn(1)).toBeCloseTo(1, 2);
  });

  it('outBack overshoots past 1 before settling', () => {
    const peak = Math.max(...Array.from({length: 101}, (_, i) => ease.outBack(i / 100)));
    expect(peak).toBeGreaterThan(1);
  });

  it('inOutCubic is symmetric around the midpoint', () => {
    expect(ease.inOutCubic(0.5)).toBeCloseTo(0.5, 5);
    expect(ease.inOutCubic(0.25)).toBeCloseTo(1 - ease.inOutCubic(0.75), 5);
  });
});
