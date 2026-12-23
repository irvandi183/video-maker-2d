#!/usr/bin/env node
/**
 * Turn narration word times into named beats for Remotion and Blender. Re-run after swapping the VO.
 *
 *   npm run beats -- --words public/audio/<slug>/vo.words.json --rules src/projects/<slug>/beat-rules.json
 *                    --out src/projects/<slug>/beats.json
 */
import {readFileSync, writeFileSync} from 'node:fs';
import {buildBeats, type BeatRule, type BeatWord} from '../src/lib/word-beats.ts';

function need(name: string): string {
  const i = process.argv.indexOf(`--${name}`);
  const value = i >= 0 ? process.argv[i + 1] : undefined;
  if (!value || value.startsWith('--')) {
    throw new Error(`Missing --${name}`);
  }
  return value;
}

interface RuleFile {
  lead: number;
  tail: number;
  fps: number;
  rules: Record<string, BeatRule>;
}

function main(): void {
  const words = JSON.parse(readFileSync(need('words'), 'utf8')) as BeatWord[];
  const {rules, ...timing} = JSON.parse(readFileSync(need('rules'), 'utf8')) as RuleFile;
  const sheet = buildBeats(words, rules, timing);
  const out = need('out');
  writeFileSync(out, `${JSON.stringify(sheet, null, 2)}\n`);
  process.stdout.write(`${Object.keys(sheet.beats).length} beats, ${sheet.totalFrames} frames → ${out}\n`);
}

try {
  main();
} catch (error: unknown) {
  process.stderr.write(`Error: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
