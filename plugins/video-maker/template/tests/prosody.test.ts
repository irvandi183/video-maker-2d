import {describe, expect, it} from 'vitest';
import {estimateF0Track, semitoneStats} from '../src/lib/prosody';

const SR = 16000;

function tone(hz: number, seconds: number, amplitude = 0.5): Float32Array {
  return Float32Array.from({length: Math.round(seconds * SR)}, (_, i) => amplitude * Math.sin((2 * Math.PI * hz * i) / SR));
}

function concat(...parts: Float32Array[]): Float32Array {
  const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
  parts.reduce((offset, p) => {
    out.set(p, offset);
    return offset + p.length;
  }, 0);
  return out;
}

describe('estimateF0Track', () => {
  it('finds the pitch of a steady tone', () => {
    const f0 = estimateF0Track(tone(200, 0.5), SR);
    expect(f0.length).toBeGreaterThan(10);
    const median = [...f0].sort((a, b) => a - b)[Math.floor(f0.length / 2)];
    expect(median).toBeGreaterThan(195);
    expect(median).toBeLessThan(205);
  });

  it('skips silence', () => {
    expect(estimateF0Track(concat(tone(200, 0.3), new Float32Array(SR / 2)), SR).length).toBeLessThan(40);
  });
});

describe('semitoneStats', () => {
  it('is ~0 for a flat pitch', () => {
    const stats = semitoneStats(estimateF0Track(tone(180, 0.5), SR));
    expect(stats.pitchRange).toBeLessThan(0.5);
  });

  it('measures an octave jump as ~12 semitones of range', () => {
    const stats = semitoneStats(estimateF0Track(concat(tone(150, 0.4), tone(300, 0.4)), SR));
    expect(stats.pitchRange).toBeGreaterThan(11);
    expect(stats.pitchRange).toBeLessThan(13);
  });

  it('handles empty input', () => {
    expect(semitoneStats([])).toEqual({pitchSd: 0, pitchRange: 0, voicedFrames: 0});
  });
});
