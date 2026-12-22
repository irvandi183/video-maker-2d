#!/usr/bin/env node
/**
 * Finish an audio stem before it goes into CapCut.
 *
 *   npm run audio:master -- --in <file> --out <file.mp3> [--preset vo|music|sfx] [--lufs -16] [--room]
 *
 * vo:    high-pass, de-ess, light EQ (less mud, more presence), gentle compression, -16 LUFS
 * music: high-pass, -26 LUFS (bed under the VO)
 * sfx:   -20 LUFS
 */
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {isAudioPreset, masterFilter} from '../src/lib/audio-presets.ts';

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  const value = i >= 0 ? process.argv[i + 1] : undefined;
  return value && !value.startsWith('--') ? value : undefined;
}

function main(): void {
  const input = arg('in');
  const output = arg('out');
  if (!input || !output) {
    throw new Error('Usage: --in <file> --out <file.mp3> [--preset vo|music|sfx] [--lufs -16] [--room]');
  }
  if (!existsSync(input)) {
    throw new Error(`Not found: ${input}`);
  }
  const preset = arg('preset') ?? 'vo';
  if (!isAudioPreset(preset)) {
    throw new Error(`Unknown preset "${preset}" (vo | music | sfx)`);
  }
  const lufsArg = arg('lufs');
  const filter = masterFilter(preset, {lufs: lufsArg === undefined ? undefined : Number(lufsArg), room: process.argv.includes('--room')});
  const out = resolve(output);
  mkdirSync(dirname(out), {recursive: true});
  const result = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', input, '-af', filter, '-ar', '44100', '-b:a', '192k', out], {encoding: 'utf8'});
  if (result.status !== 0) {
    throw new Error(`ffmpeg failed: ${result.stderr || result.error?.message}`);
  }
  process.stdout.write(`Mastered (${preset}) → ${out}\n`);
}

try {
  main();
} catch (error: unknown) {
  process.stderr.write(`Error: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
