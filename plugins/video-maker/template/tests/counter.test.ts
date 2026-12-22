import {describe, expect, it} from 'vitest';
import {countUp, formatNumber} from '../src/lib/counter';

describe('formatNumber', () => {
  it('formats with prefix, separator and decimals', () => {
    expect(formatNumber(10273, {prefix: '$', separator: ','})).toBe('$10,273');
    expect(formatNumber(1234.5, {decimals: 2, suffix: ' USD'})).toBe('1234.50 USD');
  });

  it('keeps the sign in front of the prefix', () => {
    expect(formatNumber(-1500, {prefix: '$', separator: '.'})).toBe('-$1.500');
  });

  it('uses no grouping by default', () => {
    expect(formatNumber(1000000)).toBe('1000000');
  });
});

describe('countUp', () => {
  it('interpolates and rounds', () => {
    expect(countUp(10000, 15000, 0.5, {prefix: '$'})).toBe('$12500');
    expect(countUp(0, 1, 0.333, {decimals: 1})).toBe('0.3');
  });

  it('clamps progress outside 0–1', () => {
    expect(countUp(0, 100, -1)).toBe('0');
    expect(countUp(0, 100, 2)).toBe('100');
  });
});
