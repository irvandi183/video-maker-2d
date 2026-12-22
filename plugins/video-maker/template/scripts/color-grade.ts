#!/usr/bin/env node
/**
 * Auto colour-correct a stretch of user footage into a vertical working copy (original is only read).
 *
 *   npm run grade -- --in <video> --out <file.mp4> [--look natural|warm|night] [--from 12] [--to 22]
 *                    [--size 1080x1920] [--fps 30] [--preview analysis/<slug>/grade.png]
 *
 * Measures exposure/colour on 1 fps samples, builds an ffmpeg chain (src/lib/color-grade.ts),
 * renders H.264 CRF 16 scaled/cropped to --size, keeps the original audio untouched (re-encoded AAC only),
 * and writes a before|after preview frame.
 */
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {filterChain, gradeFor, isLook, meanStats, parseSignalstats} from '../src/lib/color-grade.ts';

function flag(name: string, fallback?: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  const value = i >= 0 ? process.argv[i + 1] : undefined;
  return value && !value.startsWith('--') ? value : fallback;
}

function ffmpeg(args: string[]): string {
  const r = spawnSync('ffmpeg', args, {encoding: 'utf8', maxBuffer: 64 * 1024 * 1024});
  if (r.status !== 0) {
    throw new Error(`ffmpeg failed: ${r.stderr.slice(-600)}`);
  }
  return r.stdout;
}

function main(): void {
  const input = flag('in');
  const out = flag('out');
  if (!input || !out || !existsSync(input)) {
    throw new Error('Usage: --in <video> --out <file.mp4> [--look natural|warm|night] [--from s] [--to s] [--size 1080x1920] [--fps 30] [--preview png]');
  }
  const look = flag('look', 'natural') ?? 'natural';
  if (!isLook(look)) {
    throw new Error(`Unknown look "${look}" (natural | warm | night)`);
  }
  const from = Number(flag('from', '0'));
  const to = flag('to');
  const [w, h] = (flag('size', '1080x1920') ?? '1080x1920').split('x').map(Number);
  const fps = Number(flag('fps', '30'));
  const range = ['-ss', String(from), ...(to ? ['-to', String(Number(to))] : [])];
  // Convert to 8-bit first: 10-bit sources (DJI, iPhone HDR) would report 0–1023 stats and tint green.
  const stats = meanStats(parseSignalstats(ffmpeg(['-v', 'error', ...range, '-i', input, '-vf', 'fps=1,scale=360:-2,format=yuv420p,signalstats,metadata=print:file=-', '-f', 'null', '-'])));
  const params = gradeFor(stats, look);
  const grade = filterChain(params);
  const frame = `scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},fps=${fps},format=yuv420p`;
  mkdirSync(dirname(resolve(out)), {recursive: true});
  ffmpeg(['-v', 'error', '-y', ...range, '-i', input, '-vf', `${frame},${grade}`, '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', out]);
  const preview = flag('preview');
  if (preview) {
    const mid = to ? (Number(to) - from) / 2 : 1;
    mkdirSync(dirname(resolve(preview)), {recursive: true});
    ffmpeg(['-v', 'error', '-y', '-ss', String(from + mid), '-i', input, '-frames:v', '1', '-vf', `${frame},split[a][b];[b]${grade}[g];[a]scale=540:-2[x];[g]scale=540:-2[y];[x][y]hstack`, preview]);
  }
  process.stdout.write(`look ${look} | measured Y ${stats.yavg.toFixed(1)} U ${stats.uavg.toFixed(1)} V ${stats.vavg.toFixed(1)} sat ${stats.satavg.toFixed(1)}\nchain ${grade}\nout ${out}${preview ? `\npreview ${preview} (left original, right graded)` : ''}\n`);
}

try {
  main();
} catch (error: unknown) {
  process.stderr.write(`Error: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
}
