#!/usr/bin/env node
/**
 * Self-check a rendered 9:16 video before it goes to the user.
 *
 *   npm run qc -- --in out/<slug>/<file>.mp4 [--script <narration.json[#lineId]|script.txt>] [--stt]
 *                 [--comp <CompositionId> [--props <props.json>]] [--report analysis/<slug>/qc] [--min-dur 15] [--max-dur 45]
 *
 * Rules come from references/qc.md (video-maker skill) (ids Q01–Q37 in the report).
 * Video checks (ffmpeg): 1080×1920 / 30 fps / h264, duration (target 20–35 s), loudness −16 LUFS ±1.5,
 * true peak ≤ −1 dBTP, sound within 0.6 s (hook), no silent holes, no black frames, no frozen picture, a
 * real visual change at least every 3.5 s with a median gap ≤ 3 s. --stt: transcribe (ElevenLabs Scribe),
 * compare with the script (word error rate) and measure the VO pace (135–160 words/min). --comp: read the
 * composition's QC data (props.qc: texts, CTA, project mention, SFX cues, audio stems) for words per text,
 * reading time, hook, one CTA, SFX density and music-under-voice level, and render a QC mask (text boxes
 * in magenta) to test every frame against the Reels safe zone. Always writes a safe-zone contact sheet.
 * Exit code 1 when any check fails.
 */
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {basename, extname, join, resolve} from 'node:path';
import {
  checkAudio,
  checkFormat,
  checkMask,
  checkMusicGap,
  checkNarration,
  checkPace,
  checkStructure,
  checkTexts,
  checkVisual,
  DEFAULT_QC,
  parseIntervals,
  parseLoudness,
  sceneGaps,
  summarize,
  type CheckResult,
  type MaskFrame,
  type PromoQc,
  type QcThresholds,
  type TextItem,
  type TimedWord,
  type VideoInfo,
} from '../src/lib/qc.ts';

function flag(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  const value = i >= 0 ? process.argv[i + 1] : undefined;
  return value && !value.startsWith('--') ? value : undefined;
}

function run(cmd: string, args: string[], maxBuffer = 64 * 1024 * 1024): {stdout: string; stderr: string; status: number | null} {
  const r = spawnSync(cmd, args, {encoding: 'utf8', maxBuffer});
  return {stdout: r.stdout ?? '', stderr: r.stderr ?? '', status: r.error ? null : r.status};
}

/** Like run(), but a failed tool stops the QC: a silent ffmpeg failure must never read as "pass". */
function mustRun(cmd: string, args: string[], what: string): {stdout: string; stderr: string} {
  const r = run(cmd, args);
  if (r.status !== 0) {
    throw new Error(`${what} failed (${cmd} exit ${r.status ?? 'spawn error'}): ${r.stderr.trim().split(/\r?\n/).pop() ?? ''}`);
  }
  return r;
}

function probe(file: string): VideoInfo {
  const r = run('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_streams', '-show_format', file]);
  const json = JSON.parse(r.stdout) as {streams?: Record<string, string>[]; format?: {duration?: string}};
  const video = json.streams?.find((s) => s.codec_type === 'video');
  if (!video) {
    throw new Error(`${file}: no video stream`);
  }
  const [num, den] = (video.r_frame_rate ?? '0/1').split('/').map(Number);
  return {
    width: Number(video.width),
    height: Number(video.height),
    fps: den ? num / den : 0,
    duration: Number(json.format?.duration ?? 0),
    videoCodec: video.codec_name ?? '',
    pixFmt: video.pix_fmt ?? '',
    hasAudio: Boolean(json.streams?.some((s) => s.codec_type === 'audio')),
  };
}

/** One decode at low resolution: loudness, silences, black frames, frozen picture. */
function analyse(file: string, info: VideoInfo): {audio: CheckResult[]; visual: CheckResult[]} {
  const t = thresholds(info);
  const args = ['-hide_banner', '-nostats', '-i', file, '-vf', `scale=270:-2,blackdetect=d=0.05:pic_th=0.97,freezedetect=n=0.0008:d=${t.maxFreeze}`];
  const log = mustRun('ffmpeg', [...args, ...(info.hasAudio ? ['-af', 'silencedetect=n=-45dB:d=0.4,ebur128=peak=true'] : ['-an']), '-f', 'null', '-'], 'Video/audio analysis').stderr;
  const scenes = mustRun('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-vf', "scale=270:-2,select='gte(scene,0)',metadata=print:key=lavfi.scene_score:file=-", '-an', '-f', 'null', '-'], 'Scene detection').stdout;
  const scores = [...scenes.matchAll(/scene_score=([0-9.]+)/g)].map((m) => Number(m[1]));
  if (scores.length === 0) {
    throw new Error('Scene detection returned no frames: pacing cannot be checked');
  }
  const visual = checkVisual(
    {black: parseIntervals(log, 'black', info.duration), freeze: parseIntervals(log, 'freeze', info.duration), still: sceneGaps(scores, info.fps || 30, t.sceneThreshold)},
    info.duration,
    t,
  );
  const audio = info.hasAudio ? checkAudio(parseLoudness(log), parseIntervals(log, 'silence', info.duration), info.duration, t) : [];
  return {audio, visual};
}

let overrides: Partial<QcThresholds> = {};
const thresholds = (info?: VideoInfo): QcThresholds => ({...DEFAULT_QC, ...(info ? {} : {}), ...overrides});

/** Script text from a narration manifest (lines[].text, [tags] dropped) or a plain text file. */
function scriptText(spec: string): string {
  const [path, id] = spec.split('#');
  const raw = readFileSync(path, 'utf8');
  if (extname(path) === '.json') {
    const json = JSON.parse(raw) as {lines?: {id?: string; text?: string}[]};
    const lines = (json.lines ?? []).filter((l) => !id || l.id === id);
    if (id && lines.length === 0) {
      throw new Error(`No narration line "${id}" in ${path}`);
    }
    return lines.map((l) => l.text ?? '').join(' ');
  }
  return raw;
}

/** Transcribe the render: narration vs script (WER) and VO pace (Q25) from the transcript's word timings. */
function narration(file: string, script: string, reportDir: string): CheckResult[] {
  const outDir = join(reportDir, 'stt');
  const name = basename(file, extname(file));
  const txt = join(outDir, `${name}.txt`);
  // transcribe.ts skips files it has seen by name; a transcript older than the render belongs to an earlier render.
  const stale = existsSync(txt) && statSync(txt).mtimeMs < statSync(file).mtimeMs;
  const r = run(process.execPath, [...NODE_FLAGS, 'scripts/transcribe.ts', '--out-dir', outDir, '--lang', 'id', ...(stale ? ['--force'] : []), file]);
  if (r.status !== 0 || !existsSync(txt)) {
    return [{id: 'narration', label: 'Narasi sesuai naskah', level: 'warn', detail: `transkrip gagal: ${r.stderr.trim().split('\n').pop() ?? ''}`}];
  }
  const results = [checkNarration(script, readFileSync(txt, 'utf8'), thresholds())];
  const wordsPath = join(outDir, `${name}.words.json`);
  if (existsSync(wordsPath)) {
    results.push(checkPace(JSON.parse(readFileSync(wordsPath, 'utf8')) as TimedWord[], thresholds()));
  }
  return results;
}

/** Integrated loudness (LUFS) of an audio file inside public/, with a linear volume applied. */
function stemLufs(publicPath: string, volume = 1): number {
  const file = resolve('public', publicPath);
  if (!existsSync(file)) {
    throw new Error(`Audio stem ${file} (from props.qc.audio) not found`);
  }
  const log = mustRun('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-af', 'ebur128', '-f', 'null', '-'], `Loudness of ${publicPath}`).stderr;
  return parseLoudness(log).integrated + 20 * Math.log10(volume);
}

/** props.qc written by a composition's calculateMetadata (texts, cta, sfx, audio; see the qc skill reference). */
type CompositionQc = PromoQc & {
  texts?: TextItem[];
  firstWordSec?: number;
  audio?: {voice: string; music: string; musicVolume: number};
};

/** Run repo scripts with this Node directly (npm is a .cmd shim on Windows and cannot be spawned without a shell). */
const NODE_FLAGS = ['--disable-warning=ExperimentalWarning'];

const MAGENTA = (r: number, g: number, b: number): boolean => r > 200 && g < 70 && b > 200;
const SCALE = 0.25;

/** Count magenta (QC-mask) pixels per frame inside the Reels UI and outside the default text area. */
function maskFrames(maskFile: string): MaskFrame[] {
  const w = 270;
  const h = 480;
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', maskFile, '-vf', `fps=5,scale=${w}:${h}`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], {maxBuffer: 512 * 1024 * 1024});
  if (r.error || r.status !== 0 || !r.stdout) {
    throw new Error(`Decoding the QC mask ${maskFile} failed: ${r.error?.message ?? r.stderr?.toString().trim() ?? ''}`);
  }
  const data = r.stdout as Buffer;
  const frameSize = w * h * 3;
  const s = (v: number): number => Math.round(v * SCALE);
  const inUi = (x: number, y: number): boolean =>
    y < s(220) || y >= s(1470) || x < s(35) || x >= s(1045) || (x >= s(945) && y >= s(1080) && y < s(1470));
  const inText = (x: number, y: number): boolean => x >= s(60) && x < s(945) && y >= s(250) && y < s(1450);
  const frames: MaskFrame[] = [];
  for (let off = 0, i = 0; off + frameSize <= data.length; off += frameSize, i++) {
    let ui = 0;
    let outside = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = off + (y * w + x) * 3;
        if (MAGENTA(data[p], data[p + 1], data[p + 2])) {
          if (inUi(x, y)) {
            ui++;
          } else if (!inText(x, y)) {
            outside++;
          }
        }
      }
    }
    frames.push({t: i / 5, ui, outside});
  }
  return frames;
}

async function compositionChecks(comp: string, propsPath: string | undefined, reportDir: string): Promise<CheckResult[]> {
  const {withBundle} = await import('./lib/bundle.ts');
  const {renderMedia, selectComposition} = await import('@remotion/renderer');
  const props = (propsPath ? JSON.parse(readFileSync(propsPath, 'utf8')) : {}) as Record<string, unknown>;
  return withBundle(async (serveUrl) => {
    const composition = await selectComposition({serveUrl, id: comp, inputProps: props});
    const qc = (composition.props as {qc?: CompositionQc | null}).qc;
    const results = qc?.texts ? checkTexts(qc.texts, composition.fps, thresholds()) : [];
    if (qc?.texts && qc.firstWordSec !== undefined) {
      results.push(...checkStructure(qc, qc.texts, qc.firstWordSec, composition.fps, composition.durationInFrames, thresholds()));
    }
    if (qc?.audio) {
      results.push(checkMusicGap(stemLufs(qc.audio.voice), stemLufs(qc.audio.music, qc.audio.musicVolume), thresholds()));
    }
    const maskFile = join(reportDir, `${comp}.qcmask.mp4`);
    const maskProps = {...props, qcMask: true};
    const maskComp = await selectComposition({serveUrl, id: comp, inputProps: maskProps});
    await renderMedia({composition: maskComp, serveUrl, inputProps: maskProps, codec: 'h264', outputLocation: maskFile, scale: SCALE, muted: true, imageFormat: 'jpeg', crf: 23});
    return [...results, ...checkMask(maskFrames(maskFile), thresholds())];
  });
}

function markdown(file: string, info: VideoInfo, groups: Record<string, CheckResult[]>, sheet: string): string {
  const all = Object.values(groups).flat();
  const sum = summarize(all);
  const icon = {pass: '✅', warn: '⚠️', fail: '❌'} as const;
  const rows = Object.entries(groups).flatMap(([group, list]) => list.map((c) => `| ${group} | ${icon[c.level]} ${c.label} | ${c.detail} |`));
  return [
    `# QC ${basename(file)}`,
    '',
    `**Hasil: ${icon[sum.level]} ${sum.level.toUpperCase()}** (${sum.pass} lolos, ${sum.warn} peringatan, ${sum.fail} gagal) · ${info.width}×${info.height}, ${info.duration.toFixed(1)} s`,
    '',
    '| Grup | Cek | Detail |',
    '|---|---|---|',
    ...rows,
    '',
    `Lembar safe zone: \`${sheet}\` (lihat dengan mata: tidak boleh ada teks di area gelap/merah).`,
    '',
  ].join('\n');
}

async function main(): Promise<void> {
  const input = flag('in');
  if (!input || !existsSync(input)) {
    throw new Error('Usage: --in <video.mp4> [--script narration.json] [--stt] [--comp Id [--props props.json]] [--report dir]');
  }
  overrides = {
    ...(flag('min-dur') ? {minDuration: Number(flag('min-dur'))} : {}),
    ...(flag('max-dur') ? {maxDuration: Number(flag('max-dur'))} : {}),
  };
  const name = basename(input, extname(input));
  const reportDir = resolve(flag('report') ?? join('analysis', 'qc', name));
  mkdirSync(reportDir, {recursive: true});
  const info = probe(input);
  const {audio, visual} = analyse(input, info);
  const groups: Record<string, CheckResult[]> = {Format: checkFormat(info, thresholds(info)), Audio: audio, Visual: visual};
  const script = flag('script');
  if (script && process.argv.includes('--stt')) {
    groups.Narasi = narration(input, scriptText(script), reportDir);
  }
  const comp = flag('comp');
  const props = flag('props');
  if (comp) {
    groups.Komposisi = await compositionChecks(comp, props, reportDir);
  }
  const sheet = join(reportDir, `${name}.safezone.png`);
  const sz = run(process.execPath, [...NODE_FLAGS, 'scripts/safe-zone-check.ts', '--in', input, '--out', sheet, '--count', '8']);
  if (sz.status !== 0) {
    process.stderr.write(`safe-zone sheet failed: ${sz.stderr.trim().split(/\r?\n/).pop() ?? ''}\n`);
  }
  const all = Object.values(groups).flat();
  writeFileSync(join(reportDir, `${name}.qc.json`), `${JSON.stringify({file: input, info, groups, summary: summarize(all)}, null, 2)}\n`);
  writeFileSync(join(reportDir, `${name}.qc.md`), markdown(input, info, groups, sheet));
  const sum = summarize(all);
  for (const c of all) {
    process.stdout.write(`${c.level.toUpperCase().padEnd(4)} ${c.label}: ${c.detail}\n`);
  }
  process.stdout.write(`\nQC ${sum.level.toUpperCase()} (${sum.pass} pass, ${sum.warn} warn, ${sum.fail} fail) → ${join(reportDir, `${name}.qc.md`)}\n`);
  process.exitCode = sum.fail ? 1 : 0;
}

main().catch((error: unknown) => {
  process.stderr.write(`Error: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
