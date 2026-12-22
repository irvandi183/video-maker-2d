#!/usr/bin/env node
/**
 * Final audio safety pass on a rendered video: true-peak limit the mix (VO + music + SFX summed in
 * Remotion can overshoot −1 dBTP even when every stem is mastered). Video is copied untouched.
 *
 *   npm run finish:mix -- --in <render.mp4> --out <final.mp4> [--tp -1.5]
 *
 * The limiter runs at 4× the sample rate, so it catches inter-sample (true) peaks, not only sample peaks.
 */
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';

function flag(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  const value = i >= 0 ? process.argv[i + 1] : undefined;
  return value !== undefined && !value.startsWith('--') ? value : undefined;
}

function main(): void {
  const input = flag('in');
  const output = flag('out');
  const tp = Number(flag('tp') ?? -1.5);
  if (!input || !output) {
    throw new Error('Usage: --in <render.mp4> --out <final.mp4> [--tp -1.5]');
  }
  if (!existsSync(input)) {
    throw new Error(`${input} not found`);
  }
  if (input === output) {
    throw new Error('--out must differ from --in (the render stays as it is)');
  }
  if (!(tp < 0 && tp > -12)) {
    throw new Error(`--tp ${tp} must be between -12 and 0 dBTP`);
  }
  const limit = 10 ** (tp / 20);
  const af = `aresample=192000,alimiter=limit=${limit.toFixed(4)}:level=disabled:attack=2:release=60,aresample=48000`;
  const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', input, '-map', '0:v:0', '-map', '0:a:0', '-c:v', 'copy', '-af', af, '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', output], {encoding: 'utf8'});
  if (r.status !== 0) {
    throw new Error(`ffmpeg failed: ${r.stderr.trim()}`);
  }
  process.stdout.write(`${output}: mix limited to ${tp} dBTP\n`);
}

try {
  main();
} catch (error: unknown) {
  process.stderr.write(`Error: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
}
