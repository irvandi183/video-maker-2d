#!/usr/bin/env node
/**
 * Compare how "flat" voice-over takes are, without listening.
 *
 *   npm run vo:metrics -- <file.mp3> [more files...]
 *
 * Prints pitch variation (semitones) and loudness range (EBU R128 LRA). Higher = more lively.
 * Use for relative comparisons between takes of similar text; it is not an absolute quality score.
 */
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {basename} from 'node:path';
import {estimateF0Track, semitoneStats} from '../src/lib/prosody.ts';

const SAMPLE_RATE = 16000;

function decode(file: string): Float32Array {
  const result = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(SAMPLE_RATE), '-f', 's16le', '-'], {
    maxBuffer: 1024 * 1024 * 512,
  });
  if (result.status !== 0) {
    throw new Error(`ffmpeg failed to decode ${file}: ${result.stderr?.toString() ?? result.error?.message}`);
  }
  const pcm = new Int16Array(result.stdout.buffer, result.stdout.byteOffset, Math.floor(result.stdout.byteLength / 2));
  return Float32Array.from(pcm, (v) => v / 32768);
}

function loudnessRange(file: string): number | null {
  const result = spawnSync('ffmpeg', ['-hide_banner', '-i', file, '-af', 'ebur128', '-f', 'null', '-'], {encoding: 'utf8'});
  const matches = [...(result.stderr ?? '').matchAll(/LRA:\s+([\d.]+) LU/g)];
  return matches.length > 0 ? Number(matches[matches.length - 1][1]) : null;
}

function main(): void {
  const files = process.argv.slice(2);
  if (files.length === 0) {
    throw new Error('Usage: npm run vo:metrics -- <file.mp3> [more files...]');
  }
  process.stdout.write(`${'file'.padEnd(36)} ${'pitch sd'.padStart(9)} ${'pitch range'.padStart(12)} ${'LRA'.padStart(6)}\n`);
  files.forEach((file) => {
    if (!existsSync(file)) {
      throw new Error(`Not found: ${file}`);
    }
    const stats = semitoneStats(estimateF0Track(decode(file), SAMPLE_RATE));
    const lra = loudnessRange(file);
    process.stdout.write(
      `${basename(file).padEnd(36)} ${stats.pitchSd.toFixed(2).padStart(9)} ${stats.pitchRange.toFixed(2).padStart(12)} ${(lra === null ? '-' : lra.toFixed(1)).padStart(6)}\n`,
    );
  });
  process.stdout.write('(semitones / LU — higher = more intonation & dynamics)\n');
}

try {
  main();
} catch (error: unknown) {
  process.stderr.write(`Error: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
