import {describe, expect, it} from 'vitest';
import {px, safeId, wrap} from '../src/lib/layout';
import {CLOUD_PATH, wavyLine} from '../src/lib/shapes';
import {trailDots} from '../src/lib/trail';

const TRAIL = {count: 100, length: 0.3, seed: 't', minSize: 1, maxSize: 4, spread: 10};

describe('trailDots', () => {
  it('only returns dots behind the head within the trail length', () => {
    const dots = trailDots(0.5, TRAIL);
    expect(dots.length).toBeGreaterThan(0);
    dots.forEach((dot) => {
      expect(dot.t).toBeLessThanOrEqual(0.5);
      expect(dot.t).toBeGreaterThanOrEqual(0.5 - 0.3);
      expect(dot.age).toBeGreaterThanOrEqual(0);
      expect(dot.age).toBeLessThanOrEqual(1);
    });
  });

  it('is deterministic for the same seed and keeps dots fixed in space', () => {
    const a = trailDots(0.5, TRAIL);
    const b = trailDots(0.5, TRAIL);
    expect(a).toEqual(b);
    const later = trailDots(0.55, TRAIL);
    const shared = later.filter((dot) => a.some((d) => d.t === dot.t));
    expect(shared.length).toBeGreaterThan(0);
  });

  it('fades older dots', () => {
    const dots = trailDots(0.5, TRAIL);
    const newest = dots.reduce((m, d) => (d.age < m.age ? d : m));
    const oldest = dots.reduce((m, d) => (d.age > m.age ? d : m));
    expect(newest.opacity).toBeGreaterThan(oldest.opacity);
  });

  it('returns nothing for empty configs or before the path starts', () => {
    expect(trailDots(0.5, {...TRAIL, count: 0})).toEqual([]);
    expect(trailDots(0.5, {...TRAIL, length: 0})).toEqual([]);
    expect(trailDots(-0.1, TRAIL)).toEqual([]);
  });
});

describe('wavyLine', () => {
  it('starts and ends at the requested x range', () => {
    const d = wavyLine({x0: 0, x1: 100, y: 50, amplitude: 2, segments: 4, seed: 'g'});
    expect(d.startsWith('M 0 ')).toBe(true);
    expect(d).toMatch(/L 100 [\d.]+$/);
  });

  it('stays within the amplitude', () => {
    const d = wavyLine({x0: 0, x1: 100, y: 50, amplitude: 2, segments: 8, seed: 'g'});
    const ys = [...d.matchAll(/[ML] [\d.-]+ ([\d.-]+)/g)].map((m) => Number(m[1]));
    ys.forEach((y) => {
      expect(Math.abs(y - 50)).toBeLessThanOrEqual(2);
    });
  });

  it('handles zero segments', () => {
    expect(wavyLine({x0: 0, x1: 10, y: 0, amplitude: 0, segments: 0, seed: 'g'})).toContain('M 0 0');
  });

  it('exposes a closed cloud path', () => {
    expect(CLOUD_PATH.trim().endsWith('Z')).toBe(true);
  });
});

describe('layout helpers', () => {
  it('px scales from the 1280 reference width', () => {
    expect(px(3, 1920)).toBe(4.5);
    expect(px(10, 1000, 500)).toBe(20);
  });

  it('wrap loops values into range', () => {
    expect(wrap(110, 0, 100)).toBe(10);
    expect(wrap(-10, 0, 100)).toBe(90);
    expect(wrap(5, 3, 3)).toBe(3);
  });

  it('safeId strips characters invalid in url(#id)', () => {
    expect(safeId(':r1:')).toBe('r1');
    expect(safeId('«r2»')).toBe('r2');
  });
});
