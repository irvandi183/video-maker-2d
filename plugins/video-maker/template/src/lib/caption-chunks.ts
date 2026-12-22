/** Word-by-word caption grouping shared by caption components (frames, not seconds). */

export interface CaptionWord {
  word: string;
  from: number;
  to: number;
  /** Words from different groups (lines, clips) never share a chunk. */
  group?: string;
}

export interface CaptionChunk<W extends CaptionWord = CaptionWord> {
  words: readonly W[];
  from: number;
  to: number;
}

export interface ChunkOptions {
  maxWords: number;
  maxChars: number;
  /** Silence (frames) that always starts a new chunk. */
  gap: number;
  /** Frames a chunk appears before its first word. */
  lead: number;
  /** Frames a chunk lingers after its last word (cut short by the next chunk). */
  linger: number;
}

export const DEFAULT_CHUNKS: ChunkOptions = {maxWords: 3, maxChars: 16, gap: 10, lead: 2, linger: 12};

function startsNewChunk<W extends CaptionWord>(current: readonly W[], word: W, o: ChunkOptions): boolean {
  const prev = current[current.length - 1];
  if (!prev) {
    return false;
  }
  const chars = current.reduce((n, w) => n + w.word.length + 1, 0) + word.word.length;
  return (
    current.length >= o.maxWords ||
    chars > o.maxChars ||
    /[.,?:!]$/.test(prev.word) ||
    word.from - prev.to > o.gap ||
    prev.group !== word.group
  );
}

/** Group spoken words into short chunks: ≤ maxWords, ≤ maxChars, break on punctuation, pauses and groups. */
export function chunkWords<W extends CaptionWord>(words: readonly W[], options: Partial<ChunkOptions> = {}): CaptionChunk<W>[] {
  const o = {...DEFAULT_CHUNKS, ...options};
  const groups = words.reduce<W[][]>((acc, word) => {
    const last = acc[acc.length - 1];
    if (!last || startsNewChunk(last, word, o)) {
      return [...acc, [word]];
    }
    return [...acc.slice(0, -1), [...last, word]];
  }, []);
  return groups.map((ws, i) => {
    const next = groups[i + 1];
    const end = (ws[ws.length - 1]?.to ?? 0) + o.linger;
    const from = (ws[0]?.from ?? 0) - o.lead;
    return {words: ws, from, to: next?.[0] ? Math.min(end, next[0].from - o.lead) : end};
  });
}

/**
 * Word timings for a line without measured ones (a voice file with no transcript): the words share `from`–`to` by
 * length. Good enough for captions, not for cutting audio.
 */
export function spreadWords(text: string, from: number, to: number, group?: string): CaptionWord[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  // Short words still take time to say, hence the constant.
  const weights = words.map((word) => word.length + 2);
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const edge = (i: number): number => from + Math.round((weights.slice(0, i).reduce((sum, weight) => sum + weight, 0) / total) * (to - from));
  return words.map((word, i) => ({word, from: edge(i), to: edge(i + 1), group}));
}

/** Index of the word being spoken at `frame` inside a chunk (−1 before the first word). */
export function currentWordIndex(chunk: CaptionChunk, frame: number): number {
  return chunk.words.reduce((idx, w, i) => (frame >= w.from ? i : idx), -1);
}

/** A speech-to-text slip: the misheard word sequence and its replacement (same length). */
export interface WordFix {
  from: readonly string[];
  to: readonly string[];
}

const splitPunct = (word: string): [string, string] => {
  const match = /^(.*?)([.,?:!]*)$/.exec(word);
  return [match?.[1] ?? word, match?.[2] ?? ''];
};

function matchesAt(words: readonly {word: string}[], i: number, seq: readonly string[]): boolean {
  return seq.every((s, k) => splitPunct(words[i + k]?.word ?? '')[0].toLowerCase() === s.toLowerCase());
}

/**
 * Fix known slips for display (captions only; timing untouched). Sequences match case-insensitively
 * on words without trailing punctuation, and the punctuation is kept. E.g. ["ABCD","1"] → ["ABC","D1"].
 */
export function fixWords<W extends {word: string}>(words: readonly W[], fixes: readonly WordFix[]): W[] {
  for (const fix of fixes) {
    if (fix.from.length !== fix.to.length || fix.from.length === 0) {
      throw new Error(`Word fix ${fix.from.join(' ')} → ${fix.to.join(' ')} needs equal, non-empty lengths`);
    }
  }
  const out = [...words];
  for (let i = 0; i < out.length; i++) {
    const fix = fixes.find((f) => matchesAt(out, i, f.from));
    if (fix) {
      fix.to.forEach((replacement, k) => {
        const current = out[i + k];
        if (current) {
          out[i + k] = {...current, word: `${replacement}${splitPunct(current.word)[1]}`};
        }
      });
      i += fix.from.length - 1;
    }
  }
  return out;
}
