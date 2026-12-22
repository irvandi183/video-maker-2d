#!/usr/bin/env node
/**
 * Numbered contact sheets of a photo folder, to pick photos by number instead of opening hundreds of files.
 *
 *   npm run photos:sheet -- --dir "<folder>" --out analysis/<slug>/photos [--cols 6] [--rows 5]
 *
 * Writes sheet_01.jpg, sheet_02.jpg, … and index.tsv (number, file, width, height, orientation). Sources are only read.
 */
import {mkdirSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {extname, join, relative, resolve} from 'node:path';
import {orientationOf} from '../src/lib/footage.ts';
import {probe, run} from './lib/media.ts';

const PHOTO_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif', '.tif', '.tiff']);
const CELL_W = 320;
const CELL_H = 240;

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  const value = i >= 0 ? process.argv[i + 1] : undefined;
  return value && !value.startsWith('--') ? value : undefined;
}

function count(name: string, fallback: number): number {
  const n = Number(arg(name) ?? fallback);
  if (!Number.isInteger(n) || n < 1) {
    throw new Error(`--${name} must be a whole number ≥ 1`);
  }
  return n;
}

function listPhotos(dir: string): string[] {
  return readdirSync(dir, {withFileTypes: true})
    .filter((e) => !e.name.startsWith('.'))
    .sort((a, b) => a.name.localeCompare(b.name, 'en', {numeric: true}))
    .flatMap((e) => {
      const full = join(dir, e.name);
      if (e.isDirectory()) {
        return listPhotos(full);
      }
      return PHOTO_EXT.has(extname(e.name).toLowerCase()) ? [full] : [];
    });
}

/** Upright thumbnail with its number; every thumb has the same size and pixel format, or tile drops frames. */
function thumb(file: string, n: number, out: string): void {
  const label = `drawtext=text='${n}':x=6:y=6:fontsize=30:fontcolor=yellow:box=1:boxcolor=black@0.7:boxborderw=6`;
  const fit = `scale=${CELL_W}:${CELL_H}:force_original_aspect_ratio=decrease,pad=${CELL_W}:${CELL_H}:(ow-iw)/2:(oh-ih)/2,setsar=1,format=yuvj420p`;
  run('ffmpeg', ['-v', 'error', '-y', '-i', file, '-frames:v', '1', '-vf', `${fit},${label}`, '-q:v', '4', out]);
}

function main(): void {
  const dir = arg('dir');
  const outArg = arg('out');
  if (!dir || !outArg) {
    throw new Error('Usage: --dir "<folder>" --out <folder> [--cols 6] [--rows 5]');
  }
  const cols = count('cols', 6);
  const rows = count('rows', 5);
  const root = resolve(dir);
  const out = resolve(outArg);
  const files = listPhotos(root);
  if (files.length === 0) {
    throw new Error(`no photos in ${root}`);
  }
  const thumbs = join(out, '_thumbs');
  mkdirSync(thumbs, {recursive: true});
  const skipped: string[] = [];
  const kept: string[] = [];
  const lines: string[] = [];
  for (const file of files) {
    const n = kept.length + 1;
    const name = relative(root, file).replaceAll('\\', '/');
    try {
      const {width, height, rotation} = probe(file);
      thumb(file, n, join(thumbs, `${String(n).padStart(4, '0')}.jpg`));
      kept.push(name);
      lines.push([n, name, width, height, orientationOf(width, height, rotation)].join('\t'));
    } catch (error: unknown) {
      skipped.push(`${name}: ${error instanceof Error ? error.message.split('\n')[0] : String(error)}`);
    }
  }
  if (kept.length === 0) {
    throw new Error(`none of the ${files.length} photos could be read, e.g. ${skipped[0]}`);
  }
  run('ffmpeg', ['-v', 'error', '-y', '-start_number', '1', '-i', join(thumbs, '%04d.jpg'), '-vf', `tile=${cols}x${rows}:padding=4`, '-q:v', '3', join(out, 'sheet_%02d.jpg')]);
  rmSync(thumbs, {recursive: true, force: true});
  writeFileSync(join(out, 'index.tsv'), `no\tfile\twidth\theight\torientation\n${lines.join('\n')}\n`);
  process.stdout.write(`${kept.length} photos, ${Math.ceil(kept.length / (cols * rows))} sheet(s) in ${out}\n`);
  if (skipped.length > 0) {
    process.stdout.write(`${skipped.length} not readable:\n${skipped.map((s) => `  ${s}`).join('\n')}\n`);
  }
}

try {
  main();
} catch (error: unknown) {
  process.stderr.write(`photo-sheet: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
