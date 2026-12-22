import {describe, expect, it} from 'vitest';
import {scrambleText} from '../src/lib/scramble';

describe('scrambleText', () => {
  it('shows the final text once fully locked', () => {
    expect(scrambleText('4.500', 1, 7, 'a')).toBe('4.500');
    expect(scrambleText('1.200', 2, 3, 'b')).toBe('1.200');
  });

  it('keeps non-digits in place and only digits random while unlocked', () => {
    const s = scrambleText('4.500', 0, 11, 'c');
    expect(s).toHaveLength(5);
    expect(s[1]).toBe('.');
    expect(s.replace('.', '')).toMatch(/^\d{4}$/);
  });

  it('locks digits from the left', () => {
    for (let tick = 0; tick < 20; tick += 1) {
      const half = scrambleText('4.500', 0.5, tick, 'd');
      expect(half.slice(0, 3)).toBe('4.5');
    }
  });

  it('is deterministic for the same tick and seed, and changes with the tick', () => {
    expect(scrambleText('9876', 0, 4, 'e')).toBe(scrambleText('9876', 0, 4, 'e'));
    const ticks = new Set(Array.from({length: 12}, (_, t) => scrambleText('9876', 0, t, 'e')));
    expect(ticks.size).toBeGreaterThan(6);
  });
});
