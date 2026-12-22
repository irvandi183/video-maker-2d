import {describe, expect, it} from 'vitest';
import {clamp, mix, progress, readHoldFrames, sec, stagger} from '../src/lib/timing';

describe('sec', () => {
  it('converts seconds to whole frames', () => {
    expect(sec(2, 30)).toBe(60);
    expect(sec(0.5, 25)).toBe(13);
  });
});

describe('clamp', () => {
  it('limits to the default 0–1 range', () => {
    expect(clamp(-1)).toBe(0);
    expect(clamp(2)).toBe(1);
    expect(clamp(0.4)).toBe(0.4);
  });

  it('respects custom bounds', () => {
    expect(clamp(15, 0, 10)).toBe(10);
  });
});

describe('progress', () => {
  it('is 0 before, 1 after, linear in between by default', () => {
    expect(progress(5, 10, 20)).toBe(0);
    expect(progress(20, 10, 20)).toBe(0.5);
    expect(progress(40, 10, 20)).toBe(1);
  });

  it('applies the easing function', () => {
    expect(progress(20, 10, 20, (t) => t * t)).toBe(0.25);
  });

  it('acts as a step when duration is zero or negative', () => {
    expect(progress(9, 10, 0)).toBe(0);
    expect(progress(10, 10, 0)).toBe(1);
    expect(progress(11, 10, -5)).toBe(1);
  });
});

describe('stagger / mix / readHoldFrames', () => {
  it('offsets items by index', () => {
    expect(stagger(0, 4)).toBe(0);
    expect(stagger(3, 4, 10)).toBe(22);
  });

  it('mixes linearly', () => {
    expect(mix(10, 20, 0.25)).toBe(12.5);
  });

  it('gives longer holds for longer text', () => {
    expect(readHoldFrames('ab', 30)).toBe(13);
    expect(readHoldFrames('TRAVEL NETWORK', 25)).toBeGreaterThan(readHoldFrames('PLAN', 25));
  });
});
