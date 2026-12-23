#!/usr/bin/env node
/**
 * Render a 3D scene from blender/scenes with Blender, without opening its window. Blender 4.2 or newer must be installed.
 *
 *   npm run blender -- check   --scene coffee_shop --beats <beats.json>                    # surfaces that would flicker
 *   npm run blender -- stills  --scene ... --beats ... --frames 30,2.5s --out analysis/<slug>/3d
 *   npm run blender -- anchors --scene ... --beats ... --out src/projects/<slug>/anchors.json
 *   npm run blender -- film    --scene ... --beats ... --out public/<slug>/film.mp4 [--slices 3] [--scale 100]
 *
 * Options: --size 1080x1920, --samples 48, --blur 0.35, --shadow-scale 1 (0.5 is faster for night scenes), --save x.blend.
 * Blender is found automatically; set BLENDER=<path to the program> to choose another one.
 */
import {spawn} from 'node:child_process';
import {existsSync, mkdirSync, readdirSync, readFileSync, rmSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {newestInstall, sliceFrames, stillFrames} from '../src/lib/blender.ts';
import {run} from './lib/media.ts';

const RUNNER = resolve(import.meta.dirname, '../blender/run.py');
const PASS_THROUGH = ['size', 'samples', 'blur', 'shadow-scale', 'scale'];
/** Seconds between two flicker checks. */
const CHECK_STEP = '0.5';

function flag(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  const value = i >= 0 ? process.argv[i + 1] : undefined;
  return value?.startsWith('--') ? undefined : value;
}

function need(name: string): string {
  const value = flag(name);
  if (!value) {
    throw new Error(`Missing --${name}`);
  }
  return value;
}

function findBlender(): string {
  const chosen = process.env.BLENDER;
  if (chosen) {
    return chosen;
  }
  const windows = join(process.env.ProgramFiles ?? 'C:/Program Files', 'Blender Foundation');
  const newest = existsSync(windows) ? newestInstall(readdirSync(windows)) : undefined;
  if (newest) {
    return join(windows, newest, 'blender.exe');
  }
  const mac = '/Applications/Blender.app/Contents/MacOS/Blender';
  return existsSync(mac) ? mac : 'blender';
}

/** Runs Blender once; resolves with its exit code and everything it printed. */
function blender(args: readonly string[]): Promise<{code: number; output: string}> {
  const all = ['--background', '--factory-startup', '--python-exit-code', '3', '--python', RUNNER, '--', '--scene', need('scene'), '--beats', need('beats'), ...args];
  return new Promise((done, fail) => {
    const child = spawn(findBlender(), all, {stdio: ['ignore', 'pipe', 'pipe']});
    const parts: string[] = [];
    child.stdout.on('data', (d: Buffer) => parts.push(d.toString()));
    child.stderr.on('data', (d: Buffer) => parts.push(d.toString()));
    child.on('error', (e) => fail(new Error(`Blender did not start (${e.message}). Install Blender 4.2+ from blender.org or set BLENDER=<path>.`)));
    child.on('close', (code) => done({code: code ?? 1, output: parts.join('')}));
  });
}

async function render(args: readonly string[]): Promise<void> {
  const {code, output} = await blender([...args, ...PASS_THROUGH.flatMap((name) => (flag(name) ? [`--${name}`, String(flag(name))] : []))]);
  if (code !== 0) {
    throw new Error(`Blender exited ${code}:\n${output.slice(-2500)}`);
  }
}

async function check(): Promise<void> {
  const {code, output} = await blender(['--out', 'out/3d', '--check-overlaps', CHECK_STEP]);
  const lines = output.split(/\r?\n/).filter((l) => l.startsWith('OVERLAP'));
  if (code !== 0 && !lines.length) {
    throw new Error(`Blender exited ${code}:\n${output.slice(-2500)}`);
  }
  process.stdout.write(`${lines.join('\n')}\n`);
  if (code !== 0) {
    throw new Error('These surfaces share a plane and will flicker. Move one of them 2-4 mm (LAYER in blender/kit/parts.py), or pass --skip-check.');
  }
}

interface Sheet {
  fps: number;
  totalFrames: number;
}

async function stills(sheet: Sheet): Promise<void> {
  const out = resolve(need('out'));
  const frames = stillFrames(need('frames'), sheet.fps, sheet.totalFrames);
  await render(['--out', out, '--frames', frames.join(',')]);
  const files = frames.map((f) => join(out, `still_${String(f).padStart(4, '0')}.png`));
  const contact = join(out, 'sheet.png');
  const graph = `${files.map((_, i) => `[${i}:v]scale=-2:900[v${i}]`).join(';')};${files.map((_, i) => `[v${i}]`).join('')}hstack=inputs=${files.length}[out]`;
  if (files.length > 1) {
    run('ffmpeg', ['-v', 'error', '-y', ...files.flatMap((f) => ['-i', f]), '-filter_complex', graph, '-map', '[out]', '-frames:v', '1', contact]);
  }
  process.stdout.write(`${files.length} stills → ${files.length > 1 ? contact : files[0]}\n`);
}

function encode(frames: string, fps: number, out: string): void {
  mkdirSync(dirname(out), {recursive: true});
  run('ffmpeg', ['-v', 'error', '-y', '-framerate', String(fps), '-i', join(frames, 'f_%04d.png'), '-c:v', 'libx264', '-preset', 'medium', '-crf', '13', '-pix_fmt', 'yuv420p', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-g', '15', '-movflags', '+faststart', out]);
}

async function film(sheet: Sheet): Promise<void> {
  const out = resolve(need('out'));
  if (!process.argv.includes('--skip-check')) {
    await check();
  }
  const frames = resolve('out/3d', need('scene'));
  rmSync(frames, {recursive: true, force: true});
  const slices = sliceFrames(sheet.totalFrames, Number(flag('slices') ?? '3'));
  const save = flag('save');
  await Promise.all(slices.map((s, i) => render(['--out', frames, '--start', String(s.start), '--end', String(s.end), ...(save && i === 0 ? ['--save', resolve(save)] : [])])));
  const count = readdirSync(frames).filter((f) => /^f_\d+\.png$/.test(f)).length;
  if (count !== sheet.totalFrames) {
    throw new Error(`Expected ${sheet.totalFrames} frames in ${frames}, found ${count}`);
  }
  encode(frames, sheet.fps, out);
  process.stdout.write(`${count} frames → ${out}\n`);
}

async function main(): Promise<void> {
  const command = process.argv[2];
  const sheet = JSON.parse(readFileSync(need('beats'), 'utf8')) as Sheet;
  if (command === 'check') {
    await check();
  } else if (command === 'stills') {
    await stills(sheet);
  } else if (command === 'anchors') {
    await render(['--out', 'out/3d', '--anchors', resolve(need('out'))]);
    process.stdout.write(`anchors → ${resolve(need('out'))}\n`);
  } else if (command === 'film') {
    await film(sheet);
  } else {
    throw new Error('Usage: npm run blender -- check|stills|anchors|film --scene <name> --beats <beats.json> [--out ...]');
  }
}

try {
  await main();
} catch (error: unknown) {
  process.stderr.write(`Error: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
