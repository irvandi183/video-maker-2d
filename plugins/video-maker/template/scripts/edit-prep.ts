#!/usr/bin/env node
/**
 * Grade + trim every footage shot of an edit list into 1080p30 working copies under public/.
 *
 *   npm run edit:prep -- --edit src/projects/<slug>/footage.ts [--only id,id] [--force] [--preview-dir analysis/<slug>/grade]
 *
 * The edit module exports SHOTS (FootageShot[]), SOURCE_DIR and workFile(id). Each copy covers the shot plus
 * handles (src/lib/edit-list.ts trimRange) and goes through scripts/color-grade.ts. Sources are only read.
 * look 'none' keeps the camera colour: trim + scale/crop only (HDR10/HLG sources are tone-mapped to SDR BT.709),
 * plus the shot's optional tone fix (black point, chroma gain, masked shadow lift: src/lib/tone-fix.ts).
 * Every clip is checked first: a cut that runs past the end of its source stops the run (it would freeze).
 * An optional PHOTOS export ({id, file}[]) with photoFile(id) also copies photos: upright, long side ≤ 2560, JPEG.
 * An optional SIZE export ('1080x1920') sets the frame; default 1920x1080. A shot's own `size` overrides it
 * (a landscape clip in a portrait-clip edit).
 */
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {DEFAULT_XF, trimRange} from '../src/lib/edit-list.ts';
import {type ToneFix, toneFixFilter} from '../src/lib/tone-fix.ts';
import {probe} from './lib/media.ts';

interface Shot {
  id: string;
  file?: string;
  start: number;
  end: number;
  src?: number;
  rate?: number;
  xf?: number;
  /** Frames this shot keeps playing under the next one; default the next shot's xf. */
  tail?: number;
  look?: string;
  tone?: ToneFix;
  /** Working-copy frame for this shot ('1920x1080'); default the module SIZE. */
  size?: string;
  /** Vertical crop position when the frame is cut from a taller picture: 0 top, 0.5 centre (default), 1 bottom. */
  focusY?: number;
}

interface Photo {
  id: string;
  file: string;
}

interface EditModule {
  SHOTS: readonly Shot[];
  SOURCE_DIR: string;
  workFile: (id: string) => string;
  SIZE?: string;
  PHOTOS?: readonly Photo[];
  photoFile?: (id: string) => string;
}

const FPS = 30;
const PHOTO_LONG_SIDE = 2560;
const EPS = 0.02;
const DEFAULT_SIZE = '1920x1080';
const HDR_TRANSFERS = new Set(['smpte2084', 'arib-std-b67']);
/** PQ/HLG → linear → BT.709 primaries → Hable tone curve → BT.709 transfer, limited range. */
const TONEMAP = 'zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv';

function flag(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  const value = i >= 0 ? process.argv[i + 1] : undefined;
  return value && !value.startsWith('--') ? value : undefined;
}

function isEditModule(m: unknown): m is EditModule {
  const x = m as Partial<EditModule> | null;
  return !!x && Array.isArray(x.SHOTS) && typeof x.SOURCE_DIR === 'string' && typeof x.workFile === 'function';
}

function run(cmd: string, args: string[], what: string): string {
  const r = spawnSync(cmd, args, {encoding: 'utf8'});
  if (r.status !== 0) {
    throw new Error(`${what}: ${(r.stderr || r.error?.message || '').trim()}`);
  }
  return r.stdout;
}

function isHdr(input: string): boolean {
  const transfer = run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=color_transfer', '-of', 'csv=p=0', input], `ffprobe ${input}`);
  return HDR_TRANSFERS.has(transfer.trim());
}

/** Camera colour kept: trim, tone-map HDR, scale/crop to size, constant fps, optional tone fix, H.264, no audio. */
function prepPlain(input: string, out: string, from: number, to: number, size: string, tone?: ToneFix, focusY = 0.5): void {
  const [w, h] = size.split('x').map(Number);
  const fy = Math.min(1, Math.max(0, focusY)).toFixed(3);
  const chain = [isHdr(input) ? TONEMAP : '', `scale=${w}:${h}:force_original_aspect_ratio=increase:flags=lanczos,crop=${w}:${h}:(iw-ow)/2:(ih-oh)*${fy},fps=${FPS},format=yuv420p`, tone ? toneFixFilter(tone, w, h) : ''].filter(Boolean).join(',');
  mkdirSync(dirname(out), {recursive: true});
  run('ffmpeg', ['-v', 'error', '-y', '-ss', from.toFixed(3), '-to', to.toFixed(3), '-i', input, '-vf', chain, '-an', '-c:v', 'libx264', '-crf', '16', '-preset', 'medium',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', out], `prep ${out}`);
}

/** A cut longer than its source would hold on the last frame in the render. */
function assertLongEnough(shot: Shot, input: string, tailFrames: number): void {
  const src = shot.src ?? 0;
  const needed = src + (shot.end - shot.start + tailFrames / FPS) * (shot.rate ?? 1);
  const {duration} = probe(input);
  if (needed > duration + EPS) {
    throw new Error(`${shot.id}: needs ${src.toFixed(2)}–${needed.toFixed(2)} s but ${input} is ${duration.toFixed(2)} s; start earlier, shorten the scene or slow it down`);
  }
}

/** Upright JPEG copy (ffmpeg applies the EXIF rotation), never enlarged. */
function prepPhoto(photo: Photo, mod: EditModule): string {
  const input = join(mod.SOURCE_DIR, photo.file);
  if (!existsSync(input)) {
    throw new Error(`source missing for photo ${photo.id}: ${input}`);
  }
  if (!mod.photoFile) {
    throw new Error('an edit module with PHOTOS must also export photoFile');
  }
  const out = join('public', mod.photoFile(photo.id));
  mkdirSync(dirname(out), {recursive: true});
  const long = PHOTO_LONG_SIDE;
  run('ffmpeg', ['-v', 'error', '-y', '-i', input, '-frames:v', '1', '-vf', `scale='if(gt(iw,ih),min(${long},iw),-2)':'if(gt(iw,ih),-2,min(${long},ih))':flags=lanczos,format=yuvj420p`, '-q:v', '3', out], `photo ${photo.id}`);
  return `${photo.id}\t${out}`;
}

function grade(shot: Shot, nextXf: number, mod: EditModule, previewDir?: string): string {
  const input = join(mod.SOURCE_DIR, shot.file ?? '');
  if (!existsSync(input)) {
    throw new Error(`source missing for ${shot.id}: ${input}`);
  }
  assertLongEnough(shot, input, nextXf);
  const {from, to} = trimRange(shot, nextXf, FPS);
  const out = join('public', mod.workFile(shot.id));
  const size = shot.size ?? mod.SIZE ?? DEFAULT_SIZE;
  if (shot.look === 'none') {
    prepPlain(input, out, from, to, size, shot.tone, shot.focusY);
    return `${shot.id}\t${from.toFixed(2)}–${to.toFixed(2)} s\t${out}\t(camera colour${shot.tone ? ' + tone fix' : ''})`;
  }
  const args = ['--disable-warning=ExperimentalWarning', 'scripts/color-grade.ts', '--in', input, '--out', out, '--look', shot.look ?? 'natural',
    '--from', from.toFixed(3), '--to', to.toFixed(3), '--size', size, '--fps', String(FPS)];
  if (previewDir) {
    args.push('--preview', join(previewDir, `${shot.id}.png`));
  }
  const r = spawnSync(process.execPath, args, {encoding: 'utf8'});
  if (r.status !== 0) {
    throw new Error(`grade failed for ${shot.id}: ${r.stderr.trim()}`);
  }
  return `${shot.id}\t${from.toFixed(2)}–${to.toFixed(2)} s\t${out}`;
}

async function main(): Promise<void> {
  const editPath = flag('edit');
  if (!editPath) {
    throw new Error('Usage: --edit <module.ts> [--only id,id] [--force] [--preview-dir dir]');
  }
  const mod: unknown = await import(pathToFileURL(resolve(editPath)).href);
  if (!isEditModule(mod)) {
    throw new Error(`${editPath} must export SHOTS, SOURCE_DIR and workFile`);
  }
  const only = flag('only')?.split(',');
  const force = process.argv.includes('--force');
  const previewDir = flag('preview-dir');
  for (const [i, shot] of mod.SHOTS.entries()) {
    const skip = !shot.file || (only && !only.includes(shot.id)) || (!force && existsSync(join('public', mod.workFile(shot.id))));
    if (skip) {
      continue;
    }
    const nextXf = shot.tail ?? (mod.SHOTS[i + 1] ? (mod.SHOTS[i + 1].xf ?? DEFAULT_XF) : 0);
    process.stdout.write(`${grade(shot, nextXf, mod, previewDir)}\n`);
  }
  for (const photo of mod.PHOTOS ?? []) {
    const done = !force && mod.photoFile && existsSync(join('public', mod.photoFile(photo.id)));
    if (done || (only && !only.includes(photo.id))) {
      continue;
    }
    process.stdout.write(`${prepPhoto(photo, mod)}\n`);
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`edit-prep: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
