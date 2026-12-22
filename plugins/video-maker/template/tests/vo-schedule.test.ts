import {describe, expect, it} from 'vitest';
import {duckVolume, nthWordTime, parseWords, placeLinesAt, scheduleLines, speechSpans, wordTime, type Schedule, type SourceLine} from '../src/lib/vo-schedule';

const LINES = [
  {id: 'a', file: 'a.mp3', duration: 2, words: [{word: 'Halo', start: 0, end: 0.5}]},
  {id: 'b', file: 'b.mp3', duration: 4, words: [{word: 'dunia', start: 1, end: 2}]},
];

describe('scheduleLines', () => {
  it('places lines after a lead with gaps, scaled by tempo', () => {
    const s = scheduleLines(LINES, {lead: 0.5, gap: 0.3, tail: 1, tempo: 2});
    expect(s.lines[0]).toMatchObject({start: 0.5, end: 1.5});
    expect(s.lines[1]).toMatchObject({start: 1.8, end: 3.8});
    expect(s.lines[1].words[0]).toEqual({word: 'dunia', start: 2.3, end: 2.8});
    expect(s.total).toBe(4.8);
  });

  it('handles an empty list', () => {
    expect(scheduleLines([], {lead: 0.5, gap: 0.3, tail: 1, tempo: 1}).total).toBe(1);
  });

  it('rejects bad options', () => {
    expect(() => scheduleLines(LINES, {lead: 0, gap: 0, tail: 0, tempo: 3})).toThrow('tempo');
    expect(() => scheduleLines(LINES, {lead: -1, gap: 0, tail: 0, tempo: 1})).toThrow('≥ 0');
  });
});

describe('duckVolume', () => {
  const speech = [{start: 2, end: 4}];
  const opts = {base: 0.4, ducked: 0.1, ramp: 0.5};

  it('ducks during speech and returns to base away from it', () => {
    expect(duckVolume(3, speech, opts)).toBe(0.1);
    expect(duckVolume(0, speech, opts)).toBe(0.4);
    expect(duckVolume(5, speech, opts)).toBe(0.4);
  });

  it('ramps around speech', () => {
    expect(duckVolume(1.75, speech, opts)).toBeCloseTo(0.25);
  });

  it('treats a zero ramp as a hard switch', () => {
    expect(duckVolume(1.9, speech, {...opts, ramp: 0})).toBe(0.4);
  });
});

describe('wordTime', () => {
  const s = scheduleLines(LINES, {lead: 0.5, gap: 0.3, tail: 1, tempo: 2});

  it('finds a word by prefix, ignoring case and punctuation', () => {
    expect(wordTime(s, 'b', 'DUN')).toBe(2.3);
  });

  it('falls back to the line start when the word is missing', () => {
    expect(wordTime(s, 'b', 'xyz')).toBe(1.8);
  });

  it('throws for an unknown line', () => {
    expect(() => wordTime(s, 'zz', 'a')).toThrow('No line');
  });
});

describe('nthWordTime', () => {
  const s: Schedule = {
    tempo: 1,
    total: 5,
    lines: [
      {
        id: 'x',
        file: 'x.mp3',
        start: 0,
        end: 4,
        words: [
          {word: 'Hari', start: 0.2, end: 0.4},
          {word: 'terakhir!', start: 0.5, end: 0.9},
          {word: 'hari', start: 2.1, end: 2.3},
        ],
      },
    ],
  };

  it('returns the nth match (1-based), ignoring case and punctuation', () => {
    expect(nthWordTime(s, 'x', 'hari')).toBe(0.2);
    expect(nthWordTime(s, 'x', 'HARI', 2)).toBe(2.1);
    expect(nthWordTime(s, 'x', 'terakhir')).toBe(0.5);
  });

  it('throws instead of falling back when the word is missing', () => {
    expect(() => nthWordTime(s, 'x', 'hari', 3)).toThrow('asked for #3');
    expect(() => nthWordTime(s, 'y', 'hari')).toThrow('No line');
  });
});

describe('parseWords', () => {
  it('accepts valid words', () => {
    expect(parseWords([{word: 'a', start: 0, end: 1}], 'x')).toEqual([{word: 'a', start: 0, end: 1}]);
  });

  it('rejects malformed payloads', () => {
    expect(() => parseWords({}, 'x.json')).toThrow('x.json: expected an array');
    expect(() => parseWords([{word: 'a'}], 'x.json')).toThrow('word 0');
  });
});

const src = (id: string, duration: number): SourceLine => ({id, file: `${id}.mp3`, duration, words: [{word: 'Halo', start: 0.1, end: 0.5}]});

describe('placeLinesAt', () => {
  it('places each line at its own start and shifts word times', () => {
    const s = placeLinesAt([src('a', 2), src('b', 1.5)], {a: 1, b: 4.2}, 8);
    expect(s.lines.map((l) => [l.start, l.end])).toEqual([
      [1, 3],
      [4.2, 5.7],
    ]);
    expect(s.lines[1].words[0]).toEqual({word: 'Halo', start: 4.3, end: 4.7});
    expect(s.total).toBe(8);
    expect(s.tempo).toBe(1);
  });

  it('rejects a missing start, an overlap and a short total', () => {
    expect(() => placeLinesAt([src('a', 2)], {}, 5)).toThrow(/No start time/);
    expect(() => placeLinesAt([src('a', 2), src('b', 1)], {a: 0, b: 1.5}, 5)).toThrow(/before the previous line ends/);
    expect(() => placeLinesAt([src('a', 2)], {a: 0}, 1)).toThrow(/shorter than the last line end/);
  });
});

describe('speechSpans', () => {
  it('merges gaps shorter than the bridge and keeps longer pauses', () => {
    const s = placeLinesAt([src('a', 2), src('b', 1), src('c', 1)], {a: 0, b: 3, c: 7}, 9);
    expect(speechSpans(s, 1.8)).toEqual([
      {start: 0, end: 4},
      {start: 7, end: 8},
    ]);
    expect(speechSpans(s, 0.5)).toHaveLength(3);
  });
});
