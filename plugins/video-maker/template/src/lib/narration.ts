/**
 * Pure helpers for ElevenLabs narration. Self-contained (no imports) so Node can run
 * scripts/tts.ts directly with type stripping.
 */

export interface NarrationLine {
  id: string;
  text: string;
  voice?: string;
}

export interface Alignment {
  characters: string[];
  starts: number[];
  ends: number[];
}

export interface WordTiming {
  word: string;
  start: number;
  end: number;
}

export const ELEVENLABS_BASE = 'https://api.elevenlabs.io';
const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNumberArray(value: unknown): value is number[] {
  return Array.isArray(value) && value.every((n) => typeof n === 'number' && Number.isFinite(n));
}

/** Validate a narration script: `[{id, text, voice?}]` or `{lines: [...]}`. Ids become file names. */
export function parseNarrationScript(input: unknown): NarrationLine[] {
  const list = isRecord(input) ? input.lines : input;
  if (!Array.isArray(list) || list.length === 0) {
    throw new Error('Narration script must be a non-empty array of {id, text}');
  }
  const lines = list.map((item: unknown, i): NarrationLine => {
    if (!isRecord(item) || typeof item.id !== 'string' || typeof item.text !== 'string') {
      throw new Error(`Line ${i}: needs string "id" and "text"`);
    }
    if (!ID_PATTERN.test(item.id)) {
      throw new Error(`Line ${i}: id "${item.id}" may only contain letters, numbers, "-" and "_"`);
    }
    if (item.text.trim() === '' || stripAudioTags(item.text) === '') {
      throw new Error(`Line ${i}: text is empty (audio tags alone are not speech)`);
    }
    if (item.voice !== undefined && (typeof item.voice !== 'string' || item.voice.trim() === '')) {
      throw new Error(`Line ${i}: voice must be a non-empty string when given`);
    }
    return typeof item.voice === 'string'
      ? {id: item.id, text: item.text.trim(), voice: item.voice}
      : {id: item.id, text: item.text.trim()};
  });
  const duplicate = lines.find((line, i) => lines.findIndex((other) => other.id === line.id) !== i);
  if (duplicate) {
    throw new Error(`Duplicate id "${duplicate.id}"`);
  }
  return lines;
}

/** Validate `alignment` from the with-timestamps endpoint. */
export function parseAlignment(input: unknown): Alignment {
  if (!isRecord(input) || !Array.isArray(input.characters)) {
    throw new Error('Alignment missing "characters"');
  }
  const {characters, character_start_times_seconds: starts, character_end_times_seconds: ends} = input;
  if (!characters.every((c) => typeof c === 'string') || !isNumberArray(starts) || !isNumberArray(ends)) {
    throw new Error('Alignment has invalid characters or timing arrays');
  }
  if (starts.length !== characters.length || ends.length !== characters.length) {
    throw new Error('Alignment arrays have different lengths');
  }
  return {characters: characters as string[], starts, ends};
}

interface WordState {
  words: WordTiming[];
  /** Nesting depth inside [audio tags]. */
  depth: number;
  /** Next visible character starts a new word. */
  boundary: boolean;
}

/** Group character timings into spoken words. Whitespace splits words; [audio tags] are dropped. */
export function alignmentToWords(alignment: Alignment): WordTiming[] {
  const {characters, starts, ends} = alignment;
  const initial: WordState = {words: [], depth: 0, boundary: true};
  const final = characters.reduce<WordState>((state, char, i) => {
    if (char === '[') {
      return {...state, depth: state.depth + 1, boundary: true};
    }
    if (char === ']') {
      return {...state, depth: Math.max(0, state.depth - 1), boundary: true};
    }
    if (state.depth > 0 || /\s/.test(char)) {
      return {...state, boundary: true};
    }
    if (state.boundary || state.words.length === 0) {
      return {...state, boundary: false, words: [...state.words, {word: char, start: starts[i], end: ends[i]}]};
    }
    const last = state.words[state.words.length - 1];
    return {...state, words: [...state.words.slice(0, -1), {word: last.word + char, start: last.start, end: ends[i]}]};
  }, initial);
  return final.words.map((w) => ({word: w.word, start: round3(w.start), end: round3(w.end)}));
}

const TAG_PATTERN = /\[[^\]]*\]/g;

/** Remove [audio tags] (for subtitles, estimates, captions). */
export function stripAudioTags(text: string): string {
  return text.replace(TAG_PATTERN, ' ').replace(/\s+/g, ' ').trim();
}

export function hasAudioTags(text: string): boolean {
  return /\[[^\]]+\]/.test(text);
}

/** Only Eleven v3/v4 interpret [audio tags]; older models read them out loud. */
export function supportsAudioTags(modelId: string): boolean {
  return /^eleven_v[34](_|$)/.test(modelId);
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

/** Rough spoken duration before spending credits (Indonesian ≈ 2.5 words/second). Tags are ignored. */
export function estimateSeconds(text: string, wordsPerSecond = 2.5): number {
  const words = stripAudioTags(text).split(/\s+/).filter(Boolean).length;
  if (words === 0 || wordsPerSecond <= 0) {
    return 0;
  }
  return Math.round((words / wordsPerSecond) * 10) / 10;
}

export interface SfxCue {
  id: string;
  /** Sound description for ElevenLabs sound generation. */
  text: string;
  /** Seconds (0.5–30 per ElevenLabs limits); omitted = model decides. */
  duration?: number;
}

/** Validate an SFX kit file: `[{id, text, duration?}]`. Ids become file names. */
export function parseSfxKit(input: unknown): SfxCue[] {
  if (!Array.isArray(input) || input.length === 0) {
    throw new Error('SFX kit must be a non-empty array of {id, text, duration?}');
  }
  const cues = input.map((item: unknown, i): SfxCue => {
    if (!isRecord(item) || typeof item.id !== 'string' || typeof item.text !== 'string' || item.text.trim() === '') {
      throw new Error(`Cue ${i}: needs string "id" and non-empty "text"`);
    }
    if (!ID_PATTERN.test(item.id)) {
      throw new Error(`Cue ${i}: id "${item.id}" may only contain letters, numbers, "-" and "_"`);
    }
    if (item.duration === undefined) {
      return {id: item.id, text: item.text.trim()};
    }
    if (typeof item.duration !== 'number' || item.duration < 0.5 || item.duration > 30) {
      throw new Error(`Cue ${i}: duration must be between 0.5 and 30 seconds`);
    }
    return {id: item.id, text: item.text.trim(), duration: item.duration};
  });
  const duplicate = cues.find((cue, i) => cues.findIndex((other) => other.id === cue.id) !== i);
  if (duplicate) {
    throw new Error(`Duplicate id "${duplicate.id}"`);
  }
  return cues;
}

/** Validate an optional numeric voice setting from CLI input. */
export function parseRangeSetting(name: string, raw: string | undefined, min: number, max: number): number | undefined {
  if (raw === undefined) {
    return undefined;
  }
  const value = Number(raw);
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new Error(`--${name} must be a number between ${min} and ${max} (got "${raw}")`);
  }
  return value;
}

/** Validate an optional 0–1 voice setting from CLI input. */
export function parseUnitSetting(name: string, raw: string | undefined): number | undefined {
  return parseRangeSetting(name, raw, 0, 1);
}

/** Eleven v4 exposes only stability & similarity; style/speed/speaker boost belong to older models. */
export function supportsStyleSettings(modelId: string): boolean {
  return !/^eleven_v4(_|$)/.test(modelId);
}

export interface TtsEndpointOptions {
  timestamps: boolean;
  outputFormat: string;
}

/** Text-to-speech URL for a voice. */
export function ttsEndpoint(voiceId: string, options: TtsEndpointOptions): string {
  if (!/^[a-zA-Z0-9]+$/.test(voiceId)) {
    throw new Error(`Invalid voice id "${voiceId}"`);
  }
  const suffix = options.timestamps ? '/with-timestamps' : '';
  return `${ELEVENLABS_BASE}/v1/text-to-speech/${voiceId}${suffix}?output_format=${encodeURIComponent(options.outputFormat)}`;
}
