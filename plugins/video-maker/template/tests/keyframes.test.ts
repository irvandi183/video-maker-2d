import {describe, expect, it} from 'vitest';
import {tween} from '../src/lib/keyframes';

describe('tween', () => {
  const keys = [
    {at: 10, v: [0, 100]},
    {at: 20, v: [10, 0]},
    {at: 20, v: [50, 50]},
    {at: 30, v: [60, 50]},
  ];

  it('holds before the first and after the last key', () => {
    expect(tween(0, keys)).toEqual([0, 100]);
    expect(tween(99, keys)).toEqual([60, 50]);
  });

  it('interpolates each channel between neighbours', () => {
    expect(tween(15, keys)).toEqual([5, 50]);
    expect(tween(25, keys)).toEqual([55, 50]);
  });

  it('applies the easing', () => {
    expect(tween(15, keys, (t) => t * t)).toEqual([2.5, 75]);
  });

  it('rejects empty, unordered and mismatched keys', () => {
    expect(() => tween(0, [])).toThrow(/at least one key/);
    expect(() => tween(0, [{at: 5, v: [0]}, {at: 1, v: [1]}])).toThrow(/out of order/);
    expect(() => tween(0, [{at: 0, v: [0]}, {at: 1, v: [1, 2]}])).toThrow(/channels/);
  });
});
