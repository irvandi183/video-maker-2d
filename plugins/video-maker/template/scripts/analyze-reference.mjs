#!/usr/bin/env node
/**
 * Frame analysis of a reference video.
 *
 *   node scripts/analyze-reference.mjs --input <video> [--out analysis/<name>] [--fps 4]
 *        [--cols 4] [--rows 4] [--width 320] [--panels 1] [--threshold 0.12]
 *
 * Outputs: meta.json, sheet_XX.png (timestamped contact sheets), cuts.json (per-frame change
 * scores + detected cuts per panel), key_<t>.png (full-res frames at cuts).
 */
import {existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {basename, extname, join, resolve} from 'node:path';
import {parseArgs, probe, run, TIMESTAMP} from './lib/ffmpeg.mjs';

const args = parseArgs(process.argv.slice(2), {
  fps: 4,
  cols: 4,
  rows: 4,
  width: 320,
  panels: 1,
  threshold: 0.12,
});

if (!args.input || !existsSync(args.input)) {
  process.stderr.write('Usage: --input <video> (file must exist)\n');
  process.exit(1);
}

const input = resolve(String(args.input));
const name = basename(input, extname(input));
const outDir = resolve(String(args.out ?? join('analysis', name)));
mkdirSync(outDir, {recursive: true});

const meta = probe(input);
writeFileSync(join(outDir, 'meta.json'), JSON.stringify({input, ...meta}, null, 2));

// 1. Contact sheets
run('ffmpeg', [
  '-v', 'error', '-y', '-i', input,
  '-vf', `fps=${args.fps},scale=${args.width}:-1,${TIMESTAMP},tile=${args.cols}x${args.rows}`,
  join(outDir, 'sheet_%02d.png'),
]);

// 2. Per-frame scene scores per panel (cwd = outDir so the metadata file path has no drive colon)
const panelHeight = Math.floor(meta.height / args.panels);
const panels = Array.from({length: args.panels}, (_, p) => {
  const file = `scene_${p}.txt`;
  run('ffmpeg', [
    '-v', 'error', '-i', input, '-an',
    '-vf', `crop=${meta.width}:${panelHeight}:0:${p * panelHeight},select='gte(scene,0)',metadata=print:file=${file}`,
    '-f', 'null', '-',
  ], {cwd: outDir});
  const text = readFileSync(join(outDir, file), 'utf8');
  rmSync(join(outDir, file));
  const times = [...text.matchAll(/pts_time:([\d.]+)/g)].map((m) => Number(m[1]));
  const scores = [...text.matchAll(/scene_score=([\d.]+)/g)].map((m) => Number(m[1]));
  const frames = times.map((t, i) => ({t, score: scores[i] ?? 0}));
  return {panel: p, cuts: detectCuts(frames, args.threshold, meta.fps), frames};
});

writeFileSync(join(outDir, 'cuts.json'), JSON.stringify({threshold: args.threshold, panels}, null, 2));

// 3. Full-res keyframes at cuts (deduped across panels) + start/middle/end
const keyTimes = dedupe([
  0,
  meta.duration / 2,
  Math.max(0, meta.duration - 0.1),
  ...panels.flatMap((p) => p.cuts.map((c) => c.t + 0.05)),
]);
keyTimes.forEach((t) => {
  run('ffmpeg', ['-v', 'error', '-y', '-ss', t.toFixed(2), '-i', input, '-frames:v', '1', join(outDir, `key_${t.toFixed(2)}.png`)]);
});

process.stdout.write(
  [
    `Analyzed ${input}`,
    `  ${meta.width}x${meta.height} @ ${meta.fps.toFixed(2)}fps, ${meta.duration.toFixed(2)}s, audio: ${meta.hasAudio}`,
    ...panels.map((p) => `  panel ${p.panel}: cuts at ${p.cuts.map((c) => c.t.toFixed(2)).join(', ') || '(none)'}`),
    `  output: ${outDir}`,
  ].join('\n') + '\n',
);

/**
 * Frames whose change score exceeds the threshold; neighbours within 3 frames collapse to the max.
 * @param {{t: number, score: number}[]} frames
 * @param {number} threshold
 * @param {number} fps
 */
function detectCuts(frames, threshold, fps) {
  const window = 3 / fps;
  const peaks = frames.filter((f) => f.score > threshold);
  return peaks.filter((f) => !peaks.some((o) => o !== f && Math.abs(o.t - f.t) <= window && o.score > f.score));
}

/** @param {number[]} values */
function dedupe(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted.filter((v, i) => i === 0 || v - sorted[i - 1] > 0.2);
}
