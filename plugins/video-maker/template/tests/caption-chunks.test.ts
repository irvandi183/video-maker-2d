import {describe, expect, it} from 'vitest';
import {chunkWords, currentWordIndex, fixWords, spreadWords, type CaptionWord} from '../src/lib/caption-chunks';

const w = (word: string, from: number, to: number, group = 'a'): CaptionWord => ({word, from, to, group});

describe('chunkWords', () => {
  it('groups up to three short words and lingers until the next chunk', () => {
    const chunks = chunkWords([w('yuk', 0, 5), w('datang', 6, 12), w('ke', 13, 15), w('kedai', 16, 22)]);
    expect(chunks.map((c) => c.words.map((x) => x.word))).toEqual([['yuk', 'datang', 'ke'], ['kedai']]);
    expect(chunks[0].from).toBe(-2);
    expect(chunks[0].to).toBe(14);
    expect(chunks[1].to).toBe(34);
  });

  it('breaks on punctuation, long pauses, length and group changes', () => {
    const chunks = chunkWords([
      w('Halo.', 0, 5),
      w('teman', 6, 10),
      w('semua', 40, 45),
      w('Kata-Yang-Panjang-Sekali', 46, 60),
      w('dua', 61, 65, 'b'),
    ]);
    expect(chunks.map((c) => c.words.length)).toEqual([1, 1, 1, 1, 1]);
  });

  it('accepts custom limits', () => {
    const chunks = chunkWords([w('a', 0, 1), w('b', 2, 3), w('c', 4, 5)], {maxWords: 2});
    expect(chunks.map((c) => c.words.length)).toEqual([2, 1]);
  });
});

describe('currentWordIndex', () => {
  it('returns the last word that has started', () => {
    const [chunk] = chunkWords([w('satu', 0, 5), w('dua', 6, 10)]);
    expect(currentWordIndex(chunk, -1)).toBe(-1);
    expect(currentWordIndex(chunk, 7)).toBe(1);
  });
});

describe('spreadWords', () => {
  it('fills the window without gaps and gives longer words more time', () => {
    const words = spreadWords('yuk mampir  sekarang', 10, 70, 's1');
    expect(words.map((x) => x.word)).toEqual(['yuk', 'mampir', 'sekarang']);
    expect(words[0].from).toBe(10);
    expect(words[2].to).toBe(70);
    expect(words[1].from).toBe(words[0].to);
    expect(words[2].to - words[2].from).toBeGreaterThan(words[0].to - words[0].from);
    expect(words.every((x) => x.group === 's1')).toBe(true);
  });

  it('returns nothing for an empty line', () => {
    expect(spreadWords('  ', 0, 30)).toEqual([]);
  });
});

describe('fixWords', () => {
  const fixes = [
    {from: ['Keda', 'Conto'], to: ['Kedai', 'Contoh']},
    {from: ['ABCD', '1'], to: ['ABC', 'D1']},
    {from: ['Halamn'], to: ['Halaman']},
  ];
  const words = (...list: string[]): CaptionWord[] => list.map((word, i) => w(word, i * 10, i * 10 + 5));

  it('replaces sequences and single words, keeping punctuation and timing', () => {
    const out = fixWords(words('di', 'ABCD', '1', 'dan', 'keda', 'conto', 'Group', 'Halamn,'), fixes);
    expect(out.map((x) => x.word)).toEqual(['di', 'ABC', 'D1', 'dan', 'Kedai', 'Contoh', 'Group', 'Halaman,']);
    expect(out[1].from).toBe(10);
  });

  it('leaves partial matches alone', () => {
    expect(fixWords(words('Halaman', '1', 'ABCD'), fixes).map((x) => x.word)).toEqual(['Halaman', '1', 'ABCD']);
  });

  it('rejects fixes of unequal length', () => {
    expect(() => fixWords(words('a'), [{from: ['a', 'b'], to: ['c']}])).toThrow(/equal/);
  });
});
