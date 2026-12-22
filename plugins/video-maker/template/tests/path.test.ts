import {describe, expect, it} from 'vitest';
import {angleOf, samplePath} from '../src/lib/path';

describe('samplePath', () => {
  it('samples point and tangent on a straight line', () => {
    const s = samplePath('M 0 0 L 100 0', 25);
    expect(s.x).toBeCloseTo(25);
    expect(s.y).toBeCloseTo(0);
    expect(s.tx).toBeCloseTo(1);
    expect(s.ty).toBeCloseTo(0);
  });

  it('throws on an unusable path instead of returning garbage', () => {
    expect(() => samplePath('', 0)).toThrow();
  });
});

describe('angleOf', () => {
  it('returns travel direction in degrees', () => {
    expect(angleOf(samplePath('M 0 0 L 100 0', 10))).toBeCloseTo(0);
    expect(angleOf(samplePath('M 0 0 L 0 100', 10))).toBeCloseTo(90);
  });
});
