#!/usr/bin/env node
/**
 * Index a footage library once so clips can be picked by scene/VO later.
 *
 *   npm run footage:index -- --dir "<folder>" [--name <library>] [--threshold 0.3] [--force]
 *   npm run footage:index -- --files "a.mp4,b.mov" --name <library>
 *
 * Writes footage/<library>/index.json (metadata, shots, quality, labels — commit this) and
 * analysis/footage/<library>/ (thumbnails + contact sheets — regenerable). Source files are only read.
 * Already-indexed files (same path/size/mtime) are skipped, keeping their labels.
 */
import {existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {basename, extname, join, resolve} from 'node:path';
import {
  clipKey,
  mean,
  orientationOf,
  parseMetadataValues,
  qualityScore,
  sampleTimes,
  segmentShots,
  shotFlags,
} from '../src/lib/footage.ts';
import type {Orientation, ShotMetrics, ShotRange} from '../src/lib/footage.ts';
import {probe, run, TIMESTAMP} from './lib/media.ts';

const VIDEO_EXT = new Set(['.mp4', '.mov', '.m4v', '.mkv', '.webm', '.avi']);

interface ShotLabels {
  room?: string;
  shotType?: string;
  camera?: string;
  light?: string;
  subject?: string;
  notes?: string;
}

interface ShotRecord extends ShotRange {
  id: string;
  index: number;
  duration: number;
  thumbs: string[];
  metrics: ShotMetrics;
  flags: string[];
  quality: number;
  labels: ShotLabels | null;
}

interface ClipRecord {
  id: string;
  file: string;
  size: number;
  mtimeMs: number;
  width: number;
  height: number;
  fps: number;
  duration: number;
  rotation: number;
  orientation: Orientation;
  hasAudio: boolean;
  sheets: string[];
  shots: ShotRecord[];
}

interface FootageIndex {
  version: 1;
  library: string;
  generatedAt: string;
  clips: ClipRecord[];
}

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  const value = i >= 0 ? process.argv[i + 1] : undefined;
  return value && !value.startsWith('--') ? value : undefined;
}

function listVideos(dir: string): string[] {
  return readdirSync(dir, {withFileTypes: true}).flatMap((entry) => {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') {
      return [];
    }
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      return listVideos(full);
    }
    return VIDEO_EXT.has(extname(entry.name).toLowerCase()) ? [full] : [];
  });
}

function sceneFrames(file: string, workDir: string): {t: number; score: number}[] {
  const out = 'scene.txt';
  run('ffmpeg', ['-v', 'error', '-i', file, '-an', '-vf', `scale=320:-2,select='gte(scene,0)',metadata=print:file=${out}`, '-f', 'null', '-'], workDir);
  const text = readFileSync(join(workDir, out), 'utf8');
  rmSync(join(workDir, out));
  const times = parseMetadataValues(text, 'pts_time');
  const scores = parseMetadataValues(text, 'lavfi.scene_score');
  return times.map((t, i) => ({t, score: scores[i] ?? 0}));
}

function lumaStats(file: string, range: ShotRange, workDir: string, edges: boolean): number {
  const out = edges ? 'edge.txt' : 'luma.txt';
  const filter = `fps=2,scale=320:-2,${edges ? 'edgedetect,' : ''}signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=${out}`;
  const duration = Math.max(0.2, range.end - range.start);
  run('ffmpeg', ['-v', 'error', '-ss', String(range.start), '-t', String(duration), '-i', file, '-an', '-vf', filter, '-f', 'null', '-'], workDir);
  const values = parseMetadataValues(readFileSync(join(workDir, out), 'utf8'), 'lavfi.signalstats.YAVG');
  rmSync(join(workDir, out));
  return Math.round(mean(values) * 100) / 100;
}

function indexShot(file: string, clipId: string, range: ShotRange, index: number, frames: {t: number; score: number}[], assets: string): ShotRecord {
  const id = `${clipId}-s${String(index).padStart(2, '0')}`;
  const thumbs = sampleTimes(range).map((t, k) => {
    const name = `thumbs/${id}_${k}.jpg`;
    run('ffmpeg', ['-v', 'error', '-y', '-ss', String(t), '-i', file, '-frames:v', '1', '-vf', 'scale=480:-2', '-q:v', '3', join(assets, name)]);
    return name;
  });
  const inside = frames.filter((f) => f.t > range.start + 0.05 && f.t < range.end - 0.05).map((f) => f.score);
  const metrics: ShotMetrics = {
    brightness: lumaStats(file, range, assets, false),
    detail: lumaStats(file, range, assets, true),
    motion: Math.round(mean(inside) * 10000) / 10000,
  };
  const duration = Math.round((range.end - range.start) * 1000) / 1000;
  return {id, index, ...range, duration, thumbs, metrics, flags: shotFlags(metrics), quality: qualityScore(metrics), labels: null};
}

function indexClip(file: string, assets: string, threshold: number, previous?: ClipRecord): ClipRecord {
  const stat = statSync(file);
  const id = clipKey(file, stat.size, stat.mtimeMs);
  const info = probe(file);
  const frames = sceneFrames(file, assets);
  const shots = segmentShots(frames, info.duration, threshold).map((range, i) => {
    const shot = indexShot(file, id, range, i, frames, assets);
    const oldLabels = previous && previous.shots.length > 0 ? previous.shots[i]?.labels ?? null : null;
    return {...shot, labels: oldLabels};
  });
  const sheetPattern = `sheets/${id}_%02d.jpg`;
  run('ffmpeg', ['-v', 'error', '-y', '-i', file, '-vf', `fps=1,scale=240:-2,${TIMESTAMP},tile=6x4`, '-q:v', '4', join(assets, sheetPattern)]);
  const sheets = readdirSync(join(assets, 'sheets')).filter((f) => f.startsWith(`${id}_`)).map((f) => `sheets/${f}`);
  return {
    id,
    file,
    size: stat.size,
    mtimeMs: Math.round(stat.mtimeMs),
    width: info.width,
    height: info.height,
    fps: Math.round(info.fps * 1000) / 1000,
    duration: Math.round(info.duration * 1000) / 1000,
    rotation: info.rotation,
    orientation: orientationOf(info.width, info.height, info.rotation),
    hasAudio: info.hasAudio,
    sheets,
    shots,
  };
}

function main(): void {
  const dir = arg('dir');
  const filesArg = arg('files');
  if (!dir && !filesArg) {
    throw new Error('Usage: --dir "<folder>" | --files "a.mp4,b.mov"  [--name <library>] [--threshold 0.3] [--force]');
  }
  const files = (dir ? listVideos(resolve(dir)) : filesArg!.split(',').map((f) => resolve(f.trim()))).filter((f) => existsSync(f));
  if (files.length === 0) {
    throw new Error('No video files found');
  }
  const library = arg('name') ?? (dir ? basename(resolve(dir)) : 'library');
  if (!/^[a-zA-Z0-9_-]+$/.test(library)) {
    throw new Error(`--name "${library}" may only contain letters, numbers, - and _`);
  }
  const indexPath = resolve('footage', library, 'index.json');
  const assets = resolve('analysis', 'footage', library);
  ['thumbs', 'sheets'].forEach((d) => mkdirSync(join(assets, d), {recursive: true}));
  mkdirSync(resolve('footage', library), {recursive: true});
  const existing: FootageIndex | null = existsSync(indexPath) ? (JSON.parse(readFileSync(indexPath, 'utf8')) as FootageIndex) : null;
  const force = process.argv.includes('--force');
  const threshold = Number(arg('threshold') ?? 0.3);

  const clips = files.map((file) => {
    const stat = statSync(file);
    const id = clipKey(file, stat.size, stat.mtimeMs);
    const previous = existing?.clips.find((c) => c.id === id);
    if (previous && !force) {
      process.stdout.write(`cached  ${basename(file)}\n`);
      return previous;
    }
    const clip = indexClip(file, assets, threshold, previous);
    process.stdout.write(`indexed ${basename(file)}: ${clip.orientation} ${clip.width}x${clip.height} ${clip.duration}s, ${clip.shots.length} shots\n`);
    return clip;
  });

  const index: FootageIndex = {version: 1, library, generatedAt: new Date().toISOString(), clips};
  writeFileSync(indexPath, JSON.stringify(index, null, 2));
  const shots = clips.reduce((n, c) => n + c.shots.length, 0);
  const unlabeled = clips.reduce((n, c) => n + c.shots.filter((s) => s.labels === null).length, 0);
  process.stdout.write(`\nIndex: ${indexPath}\nAssets: ${assets}\n${clips.length} clips, ${shots} shots, ${unlabeled} unlabeled\n`);
}

try {
  main();
} catch (error: unknown) {
  process.stderr.write(`Error: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
