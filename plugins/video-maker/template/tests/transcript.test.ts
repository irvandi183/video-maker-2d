import {describe, expect, it} from 'vitest';
import {offsetWords, parseTranscript, trimWords} from '../src/lib/transcript';

const RESPONSE = {
  language_code: 'ind',
  text: 'Halo semua (tertawa)',
  words: [
    {text: 'Halo', type: 'word', start: 0.1, end: 0.4},
    {text: ' ', type: 'spacing', start: 0.4, end: 0.45},
    {text: 'semua', type: 'word', start: 0.45, end: 0.9},
    {text: '(tertawa)', type: 'audio_event', start: 1, end: 1.6},
    {text: 'rusak', type: 'word', start: null, end: null},
  ],
};

describe('parseTranscript', () => {
  it('keeps words and audio events, drops spacing and untimed tokens', () => {
    const t = parseTranscript(RESPONSE);
    expect(t.language).toBe('ind');
    expect(t.words.map((w) => w.word)).toEqual(['Halo', 'semua']);
    expect(t.events).toEqual([{word: '(tertawa)', start: 1, end: 1.6}]);
  });

  it('defaults the language and rejects malformed payloads', () => {
    expect(parseTranscript({text: '', words: []}).language).toBe('unknown');
    expect(() => parseTranscript({text: 'x'})).toThrow('"words" array');
    expect(() => parseTranscript(null)).toThrow();
  });
});

describe('offsetWords / trimWords', () => {
  const words = [
    {word: 'a', start: 0.5, end: 1},
    {word: 'b', start: 1.2, end: 2},
    {word: 'c', start: 2.5, end: 3},
  ];

  it('shifts every word', () => {
    expect(offsetWords(words, 10)[0]).toEqual({word: 'a', start: 10.5, end: 11});
  });

  it('keeps words inside the trim window and re-times them', () => {
    expect(trimWords(words, 1, 2)).toEqual([{word: 'b', start: 0.2, end: 1}]);
  });
});
