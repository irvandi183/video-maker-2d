import {describe, expect, it} from 'vitest';
import {glintOffset, motesAt, sway, wrap} from '../src/lib/drift';

describe('wrap', () => {
  it('keeps values inside the range', () => {
    expect(wrap(5, 0, 10)).toBe(5);
    expect(wrap(12, 0, 10)).toBe(2);
    expect(wrap(-3, 0, 10)).toBe(7);
    expect(wrap(-130, -100, 1180)).toBeCloseTo(1150);
  });

  it('rejects an empty range', () => {
    expect(() => wrap(1, 5, 5)).toThrow(/empty range/);
  });
});

describe('motesAt', () => {
  const spec = {seed: 't', count: 40, width: 1920, height: 1080, rise: 1, margin: 60};

  it('is deterministic for the same time', () => {
    expect(motesAt(120, spec)).toEqual(motesAt(120, spec));
  });

  it('keeps every mote inside the wrap band with a sane size and alpha', () => {
    for (const t of [0, 333, 5000]) {
      for (const m of motesAt(t, spec)) {
        expect(m.y).toBeGreaterThanOrEqual(-spec.margin);
        expect(m.y).toBeLessThan(spec.height + spec.margin);
        expect(m.r).toBeGreaterThanOrEqual(1.6);
        expect(m.r).toBeLessThanOrEqual(8.6);
        expect(m.alpha).toBeGreaterThanOrEqual(0);
        expect(m.alpha).toBeLessThanOrEqual(0.8);
      }
    }
  });

  it('moves near motes up faster than far ones (parallax)', () => {
    const a = motesAt(0, spec);
    const b = motesAt(10, spec);
    const rise = a.map((m, i) => ({depth: m.depth, dy: m.y - b[i].y})).filter((m) => m.dy > 0 && m.dy < 20);
    const near = rise.filter((m) => m.depth > 0.7);
    const far = rise.filter((m) => m.depth < 0.3);
    expect(near.length).toBeGreaterThan(0);
    expect(far.length).toBeGreaterThan(0);
    expect(Math.min(...near.map((m) => m.dy))).toBeGreaterThan(Math.max(...far.map((m) => m.dy)));
  });
});

describe('glintOffset', () => {
  it('runs along the path and wraps', () => {
    expect(glintOffset(0, 5, 1000)).toBeCloseTo(0);
    expect(glintOffset(10, 5, 1000)).toBe(-50);
    expect(glintOffset(250, 5, 1000)).toBeCloseTo(-250);
    expect(glintOffset(10, 5, 1000, 990)).toBeCloseTo(-40);
  });

  it('runs backwards with a negative speed', () => {
    expect(glintOffset(10, -5, 1000)).toBe(-950);
  });
});

describe('sway', () => {
  it('swings between ±amplitude', () => {
    expect(sway(0, 10, 100)).toBeCloseTo(0);
    expect(sway(25, 10, 100)).toBeCloseTo(10);
    expect(sway(75, 10, 100)).toBeCloseTo(-10);
    expect(sway(0, 10, 100, 0.25)).toBeCloseTo(10);
  });

  it('rejects a zero period', () => {
    expect(() => sway(1, 1, 0)).toThrow(/period/);
  });
});
