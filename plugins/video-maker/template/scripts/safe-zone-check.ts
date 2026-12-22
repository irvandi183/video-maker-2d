#!/usr/bin/env node
/**
 * Draw the 9:16 safe-zone guide on frames of a render so text placement can be checked by eye.
 *
 *   npm run safezone -- --in out/<slug>/<file>.mp4 --out analysis/<slug>/safezone.png [--at 1.5,12,31] [--count 6]
 *
 * Shaded = Reels UI (top 220, bottom 450, sides 35), red = like/share button column,
 * green outline = default text area (Reels + TikTok). Rule: references/safe-zone.md (video-maker skill).
 * Works on a still image too (one panel, --at ignored).
 */
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync} from 'node:fs';
import {dirname, extname} from 'node:path';
import {parseArgs} from 'node:util';
import {CANVAS_9X16, guideFilter, sampleTimes} from '../src/lib/safe-zone.ts';

const PANEL_WIDTH = 360;
const IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp']);

function duration(file: string): number {
  const result = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], {encoding: 'utf8'});
  const seconds = Number(result.stdout.trim());
  if (result.status !== 0 || !Number.isFinite(seconds)) {
    throw new Error(`ffprobe could not read the duration of ${file}: ${result.stderr.trim()}`);
  }
  return seconds;
}

function parseTimes(at: string | undefined, file: string, count: number): number[] {
  if (IMAGE_EXT.has(extname(file).toLowerCase())) return [0];
  if (!at) return sampleTimes(duration(file), count);
  const times = at.split(',').map(Number);
  if (times.some((t) => !Number.isFinite(t) || t < 0)) {
    throw new Error(`--at must be comma-separated seconds, got "${at}"`);
  }
  return times;
}

function render(file: string, times: number[], out: string): void {
  const isImage = IMAGE_EXT.has(extname(file).toLowerCase());
  const inputs = times.flatMap((t) => (isImage ? ['-i', file] : ['-ss', String(t), '-i', file]));
  const {width, height} = CANVAS_9X16;
  const panels = times.map((_, i) => `[${i}:v]scale=${width}:${height},${guideFilter()},scale=${PANEL_WIDTH}:-2[p${i}]`);
  const labels = times.map((_, i) => `[p${i}]`).join('');
  const join = times.length > 1 ? `${labels}hstack=inputs=${times.length}[out]` : `${labels}null[out]`;
  mkdirSync(dirname(out), {recursive: true});
  const result = spawnSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex', [...panels, join].join(';'), '-map', '[out]', '-frames:v', '1', out], {
    encoding: 'utf8',
  });
  if (result.status !== 0) {
    throw new Error(`ffmpeg failed: ${result.stderr.trim()}`);
  }
}

function main(): void {
  const {values} = parseArgs({
    options: {in: {type: 'string'}, out: {type: 'string'}, at: {type: 'string'}, count: {type: 'string', default: '6'}},
  });
  if (!values.in || !values.out) {
    throw new Error('Usage: npm run safezone -- --in <video|image> --out <sheet.png> [--at s1,s2] [--count 6]');
  }
  if (!existsSync(values.in)) {
    throw new Error(`Input not found: ${values.in}`);
  }
  const count = Number(values.count);
  if (!Number.isInteger(count) || count < 1) {
    throw new Error(`--count must be a positive integer, got "${values.count}"`);
  }
  const times = parseTimes(values.at, values.in, count);
  render(values.in, times, values.out);
  process.stdout.write(`Safe-zone sheet (${times.length} frames at ${times.join(', ')} s): ${values.out}\n`);
}

try {
  main();
} catch (error: unknown) {
  process.stderr.write(`Error: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
}
