#!/usr/bin/env node
/**
 * Bring a narration line into the research pace band (Q25: 135–160 words/min) with ffmpeg atempo, and
 * rescale its word timings so captions and cues stay in sync.
 *
 *   npm run vo:tempo -- --in raw/<id>.mp3 --words raw/<id>.words.json --out <tmp>.mp3 --words-out <id>.words.json
 *                       [--tempo 1.07]   (default: computed from the words, aiming 3 wpm inside the band)
 *
 * Run before `npm run audio:master` (tempo first, loudness last). Prints the pace before/after.
 */
import {spawnSync} from 'node:child_process';
import {copyFileSync, existsSync, readFileSync, writeFileSync} from 'node:fs';
import {DEFAULT_QC, paceWpm, tempoForPace, type TimedWord} from '../src/lib/qc.ts';

function flag(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  const value = i >= 0 ? process.argv[i + 1] : undefined;
  return value && !value.startsWith('--') ? value : undefined;
}

function need(name: string): string {
  const value = flag(name);
  if (!value) {
    throw new Error(`Missing --${name} (usage: --in a.mp3 --words a.words.json --out b.mp3 --words-out b.words.json [--tempo t])`);
  }
  return value;
}

function readWords(path: string): TimedWord[] {
  const raw: unknown = JSON.parse(readFileSync(path, 'utf8'));
  if (!Array.isArray(raw) || !raw.every((w) => typeof w?.word === 'string' && typeof w?.start === 'number' && typeof w?.end === 'number')) {
    throw new Error(`${path}: expected [{word, start, end}]`);
  }
  return raw as TimedWord[];
}

function main(): void {
  const input = need('in');
  const words = readWords(need('words'));
  const out = need('out');
  const wordsOut = need('words-out');
  if (out === input) {
    throw new Error('--out must differ from --in (keep the raw take)');
  }
  if (!existsSync(input)) {
    throw new Error(`${input} not found`);
  }
  const before = paceWpm(words);
  const [low, high] = DEFAULT_QC.paceTarget;
  const tempo = flag('tempo') ? Number(flag('tempo')) : tempoForPace(before, low, high);
  if (!(tempo >= 0.5 && tempo <= 2)) {
    throw new Error(`Tempo ${tempo} outside atempo range 0.5–2`);
  }
  if (Math.abs(tempo - 1) < 1e-3) {
    copyFileSync(input, out);
  } else {
    const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', input, '-af', `atempo=${tempo.toFixed(4)}`, '-c:a', 'libmp3lame', '-q:a', '2', out], {encoding: 'utf8'});
    if (r.status !== 0) {
      throw new Error(`ffmpeg atempo failed: ${r.stderr.trim()}`);
    }
  }
  const scaled = words.map((w) => ({...w, start: w.start / tempo, end: w.end / tempo}));
  writeFileSync(wordsOut, `${JSON.stringify(scaled, null, 2)}\n`);
  process.stdout.write(`${input}: ${Math.round(before)} → ${Math.round(paceWpm(scaled))} wpm (tempo ${tempo.toFixed(3)})\n`);
}

try {
  main();
} catch (error: unknown) {
  process.stderr.write(`Error: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
}
