import type {TimedWord} from './vo-schedule';

/** Parsed ElevenLabs Speech-to-Text result (only what the pipeline needs). */
export interface Transcript {
  language: string;
  text: string;
  /** Spoken words with times (s); spacing tokens and audio events removed. */
  words: TimedWord[];
  /** Sound tags such as "(laughter)" with times. */
  events: TimedWord[];
}

interface RawToken {
  text?: unknown;
  type?: unknown;
  start?: unknown;
  end?: unknown;
}

function toTimed(token: RawToken): TimedWord | null {
  if (typeof token.text !== 'string' || typeof token.start !== 'number' || typeof token.end !== 'number') {
    return null;
  }
  const word = token.text.trim();
  return word ? {word, start: token.start, end: token.end} : null;
}

/** Validate and simplify the JSON returned by POST /v1/speech-to-text. */
export function parseTranscript(input: unknown): Transcript {
  const raw = input as {language_code?: unknown; text?: unknown; words?: unknown} | null;
  if (!raw || typeof raw.text !== 'string' || !Array.isArray(raw.words)) {
    throw new Error('Speech-to-text response needs "text" and a "words" array');
  }
  const words: TimedWord[] = [];
  const events: TimedWord[] = [];
  for (const token of raw.words as RawToken[]) {
    const timed = toTimed(token);
    if (!timed) {
      continue;
    }
    if (token.type === 'word') {
      words.push(timed);
    } else if (token.type === 'audio_event') {
      events.push(timed);
    }
  }
  return {language: typeof raw.language_code === 'string' ? raw.language_code : 'unknown', text: raw.text.trim(), words, events};
}

const ms = (value: number): number => Math.round(value * 1000) / 1000;

/** Shift word times by `offset` seconds (place a clip's words on the edit timeline). */
export function offsetWords(words: readonly TimedWord[], offset: number): TimedWord[] {
  return words.map((w) => ({word: w.word, start: ms(w.start + offset), end: ms(w.end + offset)}));
}

/** Words fully inside [from, to) of the source clip, re-timed so `from` becomes 0. */
export function trimWords(words: readonly TimedWord[], from: number, to: number): TimedWord[] {
  return words.filter((w) => w.start >= from && w.end <= to + 0.05).map((w) => ({word: w.word, start: ms(w.start - from), end: ms(Math.min(w.end, to) - from)}));
}
