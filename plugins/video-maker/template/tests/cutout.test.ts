import {describe, expect, it} from 'vitest';
import {boil, noise, stepFrame} from '../src/lib/cutout';

describe('stepFrame', () => {
  it('holds poses for `step` frames', () => {
    expect([0, 1, 2, 3, 4, 5, 6].map((f) => stepFrame(f, 3))).toEqual([0, 0, 0, 3, 3, 3, 6]);
  });

  it('passes frames through when step ≤ 1', () => {
    expect(stepFrame(7, 1)).toBe(7);
    expect(stepFrame(7, 0)).toBe(7);
  });
});

describe('noise', () => {
  it('is deterministic and within 0–1', () => {
    expect(noise('a')).toBe(noise('a'));
    expect(noise('a')).not.toBe(noise('b'));
    for (const s of ['x', 'toilet:3:r', '']) {
      expect(noise(s)).toBeGreaterThanOrEqual(0);
      expect(noise(s)).toBeLessThanOrEqual(1);
    }
  });
});

describe('boil', () => {
  it('stays constant within a step and changes between steps', () => {
    expect(boil('t', 3, 3, 4)).toEqual(boil('t', 5, 3, 4));
    expect(boil('t', 3, 3, 4)).not.toEqual(boil('t', 6, 3, 4));
  });

  it('is bounded by the amount', () => {
    const p = boil('piece', 12, 3, 4);
    expect(Math.abs(p.x)).toBeLessThanOrEqual(4);
    expect(Math.abs(p.y)).toBeLessThanOrEqual(4);
    expect(Math.abs(p.rotate)).toBeLessThanOrEqual(1.6);
  });
});
