/** Place separate narration lines on one timeline (for a single VO track, captions and ducking). */

export interface TimedWord {
  word: string;
  start: number;
  end: number;
}

export interface SourceLine {
  id: string;
  file: string;
  /** Seconds, at the original tempo. */
  duration: number;
  /** Word times relative to the line start, original tempo. */
  words: TimedWord[];
}

export interface ScheduledLine {
  id: string;
  file: string;
  start: number;
  end: number;
  /** Word times on the global timeline. */
  words: TimedWord[];
}

export interface Schedule {
  tempo: number;
  total: number;
  lines: ScheduledLine[];
}

export interface ScheduleOptions {
  /** Silence before the first line (s). */
  lead: number;
  /** Silence between lines (s). */
  gap: number;
  /** Silence after the last line (s). */
  tail: number;
  /** Playback speed applied to every line (1 = original, 1.08 = 8% faster). */
  tempo: number;
}

const round = (value: number): number => Math.round(value * 1000) / 1000;

export function scheduleLines(lines: readonly SourceLine[], opts: ScheduleOptions): Schedule {
  if (!(opts.tempo >= 0.5 && opts.tempo <= 2)) {
    throw new Error(`tempo must be between 0.5 and 2 (got ${opts.tempo})`);
  }
  if (opts.lead < 0 || opts.gap < 0 || opts.tail < 0) {
    throw new Error('lead, gap and tail must be ≥ 0');
  }
  let cursor = opts.lead;
  const scheduled = lines.map((line): ScheduledLine => {
    const start = cursor;
    const end = start + line.duration / opts.tempo;
    cursor = end + opts.gap;
    const words = line.words.map((w) => ({word: w.word, start: round(start + w.start / opts.tempo), end: round(start + w.end / opts.tempo)}));
    return {id: line.id, file: line.file, start: round(start), end: round(end), words};
  });
  const last = scheduled.at(-1);
  return {tempo: opts.tempo, total: round((last ? last.end : 0) + opts.tail), lines: scheduled};
}

export interface DuckOptions {
  /** Music level with no speech (linear gain). */
  base: number;
  /** Music level while someone speaks. */
  ducked: number;
  /** Fade length in and out of speech (s). */
  ramp: number;
}

/** Music gain at time `t`: `ducked` during speech, easing back to `base` within `ramp` seconds. */
export function duckVolume(t: number, speech: ReadonlyArray<{start: number; end: number}>, {base, ducked, ramp}: DuckOptions): number {
  let level = base;
  for (const {start, end} of speech) {
    const distance = t < start ? start - t : t > end ? t - end : 0;
    if (distance < ramp) {
      const k = ramp > 0 ? distance / ramp : 1;
      level = Math.min(level, ducked + (base - ducked) * k);
    }
  }
  return level;
}

const normalize = (word: string): string => word.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

/**
 * Start time (s) of the first word in line `lineId` that begins with `prefix` (case and punctuation
 * ignored). Falls back to the line start so a reworded script never breaks the animation.
 */
export function wordTime(schedule: Schedule, lineId: string, prefix: string): number {
  const line = schedule.lines.find((l) => l.id === lineId);
  if (!line) {
    throw new Error(`No line "${lineId}" in schedule`);
  }
  const target = normalize(prefix);
  const hit = line.words.find((w) => normalize(w.word).startsWith(target));
  return hit ? hit.start : line.start;
}

/**
 * Start time (s) of the `nth` word (1-based) in line `lineId` that begins with `prefix`. Strict: throws
 * when there is no such word, for real speech where a missing cue must surface instead of drifting.
 */
export function nthWordTime(schedule: Schedule, lineId: string, prefix: string, nth = 1): number {
  const line = schedule.lines.find((l) => l.id === lineId);
  if (!line) {
    throw new Error(`No line "${lineId}" in schedule`);
  }
  const target = normalize(prefix);
  const hits = line.words.filter((w) => normalize(w.word).startsWith(target));
  const hit = hits[nth - 1];
  if (!hit) {
    throw new Error(`Line "${lineId}" has ${hits.length} word(s) starting with "${prefix}", asked for #${nth}`);
  }
  return hit.start;
}

/** Validate a words.json payload from scripts/tts.ts. */
export function parseWords(input: unknown, source: string): TimedWord[] {
  if (!Array.isArray(input)) {
    throw new Error(`${source}: expected an array of words`);
  }
  return input.map((item: unknown, i): TimedWord => {
    const w = item as Partial<TimedWord> | null;
    if (!w || typeof w.word !== 'string' || typeof w.start !== 'number' || typeof w.end !== 'number') {
      throw new Error(`${source}: word ${i} needs {word, start, end}`);
    }
    return {word: w.word, start: w.start, end: w.end};
  });
}

/**
 * Place lines at hand-picked start times (s) instead of a uniform gap: trailers direct every pause.
 * Throws when a line is missing a start or would overlap the previous one.
 */
export function placeLinesAt(lines: readonly SourceLine[], starts: Readonly<Record<string, number>>, total: number): Schedule {
  let previousEnd = 0;
  const scheduled = lines.map((line): ScheduledLine => {
    const start = starts[line.id];
    if (start === undefined) {
      throw new Error(`No start time for line "${line.id}"`);
    }
    if (start < previousEnd) {
      throw new Error(`Line "${line.id}" starts at ${start}s, before the previous line ends (${previousEnd}s)`);
    }
    const end = round(start + line.duration);
    previousEnd = end;
    const words = line.words.map((w) => ({word: w.word, start: round(start + w.start), end: round(start + w.end)}));
    return {id: line.id, file: line.file, start: round(start), end, words};
  });
  if (total < previousEnd) {
    throw new Error(`total ${total}s is shorter than the last line end (${previousEnd}s)`);
  }
  return {tempo: 1, total, lines: scheduled};
}

/**
 * Spans where the music should sit under the voice: one span per line, with gaps shorter than
 * `bridge` seconds merged so the bed does not pump up and down between close lines.
 */
export function speechSpans(schedule: Schedule, bridge: number): Array<{start: number; end: number}> {
  const spans = [...schedule.lines].sort((a, b) => a.start - b.start).map((l) => ({start: l.start, end: l.end}));
  return spans.reduce<Array<{start: number; end: number}>>((out, span) => {
    const last = out.at(-1);
    if (last && span.start - last.end < bridge) {
      return [...out.slice(0, -1), {start: last.start, end: Math.max(last.end, span.end)}];
    }
    return [...out, span];
  }, []);
}
