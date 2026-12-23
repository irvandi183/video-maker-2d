/** Named beats (seconds) looked up from narration word times, shared by Remotion and Blender. */

export interface BeatWord {
  word: string;
  start: number;
  end: number;
}

/** `word` is matched exactly after lower-casing and stripping punctuation; `nth` is 1-based. */
export interface BeatRule {
  word: string;
  nth?: number;
  /** Seconds added to the word start. */
  offset?: number;
}

export interface BeatSheet {
  fps: number;
  totalFrames: number;
  /** Beat name → time in seconds. */
  beats: Record<string, number>;
}

const normalize = (word: string): string => word.toLowerCase().replace(/[^\p{L}\p{N}-]/gu, '');
const round = (value: number): number => Math.round(value * 1000) / 1000;

export function beatTime(words: readonly BeatWord[], rule: BeatRule): number {
  const nth = rule.nth ?? 1;
  const hits = words.filter((w) => normalize(w.word) === normalize(rule.word));
  const hit = hits[nth - 1];
  if (!hit) {
    throw new Error(`Word "${rule.word}" #${nth} not found (${hits.length} match)`);
  }
  return round(hit.start + (rule.offset ?? 0));
}

/** Build the beat sheet; `lead` delays the whole narration, `tail` holds after the last word. */
export function buildBeats(
  words: readonly BeatWord[],
  rules: Readonly<Record<string, BeatRule>>,
  {fps, lead, tail}: {fps: number; lead: number; tail: number},
): BeatSheet {
  const last = words.at(-1);
  if (!last) {
    throw new Error('No narration words');
  }
  const beats = Object.fromEntries(Object.entries(rules).map(([name, rule]) => [name, round(beatTime(words, rule) + lead)]));
  const end = round(last.end + lead);
  return {fps, totalFrames: Math.ceil((end + tail) * fps), beats: {...beats, end}};
}
