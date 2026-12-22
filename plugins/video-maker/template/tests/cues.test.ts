import {describe, expect, test} from 'vitest';
import {activeCue, assertAscending} from '../src/lib/cues';

describe('activeCue', () => {
  const starts = [10, 12.5, 15, 20];

  test('returns -1 before the first cue', () => {
    expect(activeCue(starts, 9.99)).toBe(-1);
  });

  test('a cue is active from its own start', () => {
    expect(activeCue(starts, 10)).toBe(0);
    expect(activeCue(starts, 12.5)).toBe(1);
  });

  test('stays on a cue until the next one starts', () => {
    expect(activeCue(starts, 14.99)).toBe(1);
  });

  test('the last cue holds after its start', () => {
    expect(activeCue(starts, 99)).toBe(3);
  });

  test('empty list has no active cue', () => {
    expect(activeCue([], 5)).toBe(-1);
  });
});

describe('assertAscending', () => {
  test('accepts strictly ascending starts', () => {
    expect(() => assertAscending([1, 2, 3], 'captions')).not.toThrow();
  });

  test('names the out-of-order cue', () => {
    expect(() => assertAscending([1, 3, 3], 'captions')).toThrow('captions: cue 2 (3) does not come after cue 1 (3)');
  });
});
