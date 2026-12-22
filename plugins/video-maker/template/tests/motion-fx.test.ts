import {describe, expect, it} from 'vitest';
import {dampedSwing, landingSquash, outlineShadow, shake, sheenPosition} from '../src/lib/motion-fx';

const SWING = {amplitudeDeg: 30, frequencyHz: 1, decay: 2};

describe('dampedSwing', () => {
  it('starts at the release angle and holds it before release', () => {
    expect(dampedSwing(0, 30, SWING)).toBeCloseTo(30);
    expect(dampedSwing(-10, 30, SWING)).toBeCloseTo(30);
  });

  it('swings to the other side after half a period', () => {
    expect(dampedSwing(15, 30, SWING)).toBeLessThan(0);
  });

  it('decays toward rest', () => {
    expect(Math.abs(dampedSwing(90, 30, SWING))).toBeLessThan(0.1);
  });
});

describe('landingSquash', () => {
  it('is neutral outside the landing window', () => {
    expect(landingSquash(-1, 10)).toEqual({scaleX: 1, scaleY: 1});
    expect(landingSquash(11, 10)).toEqual({scaleX: 1, scaleY: 1});
    expect(landingSquash(3, 0)).toEqual({scaleX: 1, scaleY: 1});
  });

  it('squashes on impact (wider, shorter)', () => {
    const s = landingSquash(0, 10, 0.25);
    expect(s.scaleY).toBeCloseTo(0.75);
    expect(s.scaleX).toBeCloseTo(1.2);
  });
});

describe('shake', () => {
  it('is zero outside its window', () => {
    expect(shake(4, 5, 6, 10)).toEqual({x: 0, y: 0});
    expect(shake(11, 5, 6, 10)).toEqual({x: 0, y: 0});
    expect(shake(5, 5, 0, 10)).toEqual({x: 0, y: 0});
  });

  it('is deterministic and bounded by the amplitude', () => {
    const a = shake(7, 5, 6, 10);
    expect(shake(7, 5, 6, 10)).toEqual(a);
    expect(Math.abs(a.x)).toBeLessThanOrEqual(10);
    expect(Math.abs(a.y)).toBeLessThanOrEqual(6);
  });
});

describe('outlineShadow', () => {
  it('builds one shadow per step around a circle', () => {
    const css = outlineShadow(4, '#fff', 8);
    expect(css.split(', ')).toHaveLength(8);
    expect(css.startsWith('4.00px 0.00px 0 #fff')).toBe(true);
  });

  it('uses at least four steps', () => {
    expect(outlineShadow(2, 'red', 1).split(', ')).toHaveLength(4);
  });
});

describe('sheenPosition', () => {
  it('returns null outside the sweep', () => {
    expect(sheenPosition(4, 5, 10)).toBeNull();
    expect(sheenPosition(16, 5, 10)).toBeNull();
    expect(sheenPosition(5, 5, 0)).toBeNull();
  });

  it('moves 0→1 across the sweep', () => {
    expect(sheenPosition(5, 5, 10)).toBe(0);
    expect(sheenPosition(10, 5, 10)).toBe(0.5);
    expect(sheenPosition(15, 5, 10)).toBe(1);
  });
});
