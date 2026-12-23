import {describe, expect, test} from 'vitest';
import {beatTime, buildBeats} from '../src/lib/word-beats';

const WORDS = [
  {word: 'Satu,', start: 0.5, end: 0.8},
  {word: 'kasirnya', start: 1, end: 1.4},
  {word: 'Kasir.', start: 2, end: 2.4},
  {word: 'kasir', start: 3, end: 3.5},
];

describe('word beats', () => {
  test('matches the exact word, ignoring case and punctuation', () => {
    expect(beatTime(WORDS, {word: 'kasir'})).toBe(2);
    expect(beatTime(WORDS, {word: 'kasir', nth: 2, offset: -0.25})).toBe(2.75);
  });

  test('throws when the word is missing', () => {
    expect(() => beatTime(WORDS, {word: 'pagar'})).toThrow('"pagar" #1 not found (0 match)');
  });

  test('builds a sheet with lead, tail and an end beat', () => {
    const sheet = buildBeats(WORDS, {satu: {word: 'satu'}}, {fps: 30, lead: 0.5, tail: 1});
    expect(sheet).toEqual({fps: 30, totalFrames: 150, beats: {satu: 1, end: 4}});
  });

  test('throws without words', () => {
    expect(() => buildBeats([], {}, {fps: 30, lead: 0, tail: 0})).toThrow('No narration words');
  });
});
