import {describe, expect, it} from 'vitest';
import {typedText, typingDuration} from '../src/lib/typewriter';

describe('typedText', () => {
  it('shows nothing before the delay', () => {
    expect(typedText('HELLO', 4, 2, 5)).toBe('');
  });

  it('shows the first character exactly at the delay', () => {
    expect(typedText('HELLO', 5, 2, 5)).toBe('H');
  });

  it('adds one character every framesPerChar frames', () => {
    expect(typedText('HELLO', 9, 2, 5)).toBe('HEL');
  });

  it('never exceeds the full text', () => {
    expect(typedText('HELLO', 500, 2)).toBe('HELLO');
  });

  it('shows everything when framesPerChar is not positive', () => {
    expect(typedText('HELLO', 0, 0)).toBe('HELLO');
  });
});

describe('typingDuration', () => {
  it('matches the frame where typedText completes', () => {
    const duration = typingDuration('HELLO', 2);
    expect(typedText('HELLO', duration - 1, 2)).toBe('HELLO');
    expect(typedText('HELLO', duration - 2, 2)).not.toBe('HELLO');
  });

  it('is zero for empty text or instant typing', () => {
    expect(typingDuration('', 2)).toBe(0);
    expect(typingDuration('HI', 0)).toBe(0);
  });
});
