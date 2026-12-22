#!/usr/bin/env node
/**
 * Side-by-side comparison of a reference video (left) and a render (right).
 *
 *   node scripts/compare.mjs --ref <reference> --render <render> [--out analysis/compare_<name>]
 *        [--fps 2] [--height 240] [--cols 2] [--rows 5]
 *
 * Outputs: sbs.mp4 (both at the render's fps, same height) and timestamped sheet_XX.png.
 */
import {existsSync, mkdirSync} from 'node:fs';
import {basename, extname, join, resolve} from 'node:path';
import {parseArgs, probe, run, TIMESTAMP} from './lib/ffmpeg.mjs';

const args = parseArgs(process.argv.slice(2), {fps: 2, height: 240, cols: 2, rows: 5});

for (const key of ['ref', 'render']) {
  if (!args[key] || !existsSync(args[key])) {
    process.stderr.write(`Usage: --ref <video> --render <video> (missing or not found: ${key})\n`);
    process.exit(1);
  }
}

const ref = resolve(String(args.ref));
const render = resolve(String(args.render));
const name = basename(render, extname(render));
const outDir = resolve(String(args.out ?? join('analysis', `compare_${name}`)));
mkdirSync(outDir, {recursive: true});

const renderMeta = probe(render);
const h = Number(args.height);
const sbs = join(outDir, 'sbs.mp4');

run('ffmpeg', [
  '-v', 'error', '-y', '-i', ref, '-i', render,
  '-filter_complex',
  `[0:v]fps=${renderMeta.fps},scale=-2:${h},setsar=1[a];[1:v]fps=${renderMeta.fps},scale=-2:${h},setsar=1[b];[a][b]hstack=inputs=2:shortest=1[v]`,
  '-map', '[v]', '-an', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', sbs,
]);

run('ffmpeg', [
  '-v', 'error', '-y', '-i', sbs,
  '-vf', `fps=${args.fps},${TIMESTAMP},tile=${args.cols}x${args.rows}`,
  join(outDir, 'sheet_%02d.png'),
]);

process.stdout.write(`Compare ready (left = reference, right = render): ${outDir}\n`);
