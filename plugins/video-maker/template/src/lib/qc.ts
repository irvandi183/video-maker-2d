/**
 * Automatic video QC: measurable rules (safe zone, loudness, music level, hook, pacing) from
 * references/qc.md (video-maker skill) (hook, pacing). Pure parsing + verdicts; scripts/qc-video.ts runs ffmpeg.
 * Self-contained (no imports) for Node type stripping.
 */

export type Level = 'pass' | 'warn' | 'fail';

export interface CheckResult {
  id: string;
  label: string;
  level: Level;
  detail: string;
}

export interface VideoInfo {
  width: number;
  height: number;
  fps: number;
  duration: number;
  videoCodec: string;
  pixFmt: string;
  hasAudio: boolean;
}

export interface Loudness {
  integrated: number;
  lra: number;
  truePeak: number;
}

export interface Interval {
  start: number;
  end: number;
}

export interface QcThresholds {
  width: number;
  height: number;
  fps: number;
  minDuration: number;
  maxDuration: number;
  /** Integrated loudness target and tolerance (LUFS). */
  lufs: number;
  lufsTolerance: number;
  /** Highest allowed true peak (dBTP). */
  maxTruePeak: number;
  /** Seconds of silence allowed before the first sound (hook must start at once). */
  maxLeadSilence: number;
  /** Longest frozen picture (s) before it counts as a glitch. */
  maxFreeze: number;
  /** Longest stretch with almost no visual change (s): pacing rule "ganti visual tiap 1,5–3 s". */
  maxStatic: number;
  /** A freeze/still this close to the end is the end card hold and is allowed (s). */
  endHold: number;
  /** Highest word error rate between script and transcribed narration. */
  maxWer: number;
  /** Scene score that counts as a real visual change (calibrated on approved videos, see docs). */
  sceneThreshold: number;
  /** Most words on one on-screen text element. */
  maxWords: number;
  /** QC-mask pixels (at 1/4 scale) tolerated in a zone before it counts. */
  maskPixels: number;
  /** Consecutive mask samples (5 fps) a violation must last; shorter = transition, ignored. */
  maskMinRun: number;
  /** Q14: target length (s); outside = warning. */
  targetDuration: [number, number];
  /** Q19: shortest hold for any text (frames), on top of 0.3 s + 0.06 s per letter. */
  minHoldFrames: number;
  /** Q25: narration pace target and warning limits (words/min). */
  paceTarget: [number, number];
  paceWarn: [number, number];
  /** Q06 / Q09: first text and the project name must appear by these times (s). */
  hookTextSec: number;
  projectSec: number;
  /** Q13: CTA starts this long before the end and stays at least this long (s). */
  ctaLeadSec: number;
  ctaMinSec: number;
  /** Q27: voice-minus-music loudness gap (LU): target band, fail below, warn above. */
  musicGap: [number, number];
  musicGapFail: number;
  musicGapWarn: number;
  /** Q15: median gap between visual events above this (s) is too slow. */
  maxMedianGap: number;
}

/**
 * Defaults from references/qc.md (video-maker skill) (rule ids Q01–Q37 in the details).
 * Research "W" (must) rules fail, "S" (should) rules warn.
 */
export const DEFAULT_QC: QcThresholds = {
  width: 1080,
  height: 1920,
  fps: 30,
  minDuration: 15,
  maxDuration: 40,
  lufs: -16,
  lufsTolerance: 1.5,
  maxTruePeak: -1,
  maxLeadSilence: 0.6,
  maxFreeze: 1.5,
  maxStatic: 3.5,
  endHold: 3,
  maxWer: 0.15,
  sceneThreshold: 0.01,
  maxWords: 7,
  maskPixels: 8,
  maskMinRun: 2,
  targetDuration: [20, 35],
  minHoldFrames: 25,
  paceTarget: [135, 160],
  paceWarn: [115, 165],
  hookTextSec: 1,
  projectSec: 5,
  ctaLeadSec: 3,
  ctaMinSec: 2,
  musicGap: [8, 12],
  musicGapFail: 6,
  musicGapWarn: 15,
  maxMedianGap: 3,
};

const r1 = (v: number): string => (Math.round(v * 10) / 10).toFixed(1);
const result = (id: string, label: string, level: Level, detail: string): CheckResult => ({id, label, level, detail});

/** ffmpeg ebur128 summary (the last one printed). */
export function parseLoudness(log: string): Loudness {
  const last = (re: RegExp): number => {
    const all = [...log.matchAll(re)];
    return all.length ? Number(all[all.length - 1][1]) : Number.NaN;
  };
  return {integrated: last(/I:\s+(-?[\d.]+) LUFS/g), lra: last(/LRA:\s+(-?[\d.]+) LU/g), truePeak: last(/Peak:\s+(-?[\d.]+|-inf) dBFS/g)};
}

const PATTERNS = {
  black: {start: /black_start:\s*(-?[\d.]+)/, end: /black_end:\s*(-?[\d.]+)/},
  freeze: {start: /freeze_start:\s*(-?[\d.]+)/, end: /freeze_end:\s*(-?[\d.]+)/},
  silence: {start: /silence_start:\s*(-?[\d.]+)/, end: /silence_end:\s*(-?[\d.]+)/},
} as const;

/** Intervals from blackdetect / freezedetect / silencedetect logs; an open interval runs to `duration`. */
export function parseIntervals(log: string, kind: keyof typeof PATTERNS, duration: number): Interval[] {
  const {start, end} = PATTERNS[kind];
  const out: Interval[] = [];
  let open: number | null = null;
  for (const line of log.split(/\r?\n/)) {
    const s = line.match(start);
    if (s && !line.match(end)) {
      open = Number(s[1]);
      continue;
    }
    const e = line.match(end);
    if (e) {
      const st = s ? Number(s[1]) : (open ?? 0);
      out.push({start: Math.max(0, st), end: Number(e[1])});
      open = null;
    }
  }
  if (open !== null) {
    out.push({start: open, end: duration});
  }
  return out;
}

export function checkFormat(info: VideoInfo, t: QcThresholds): CheckResult[] {
  const sizeOk = info.width === t.width && info.height === t.height;
  const fpsOk = Math.abs(info.fps - t.fps) < 0.01;
  const codecOk = info.videoCodec === 'h264' && info.pixFmt === 'yuv420p';
  const durOk = info.duration >= t.minDuration && info.duration <= t.maxDuration;
  const [lo, hi] = t.targetDuration;
  const inTarget = info.duration >= lo && info.duration <= hi;
  return [
    result('format', 'Ukuran 9:16', sizeOk ? 'pass' : 'fail', `${info.width}×${info.height} (target ${t.width}×${t.height})`),
    result('fps', 'Frame rate', fpsOk ? 'pass' : 'warn', `${r1(info.fps)} fps (target ${t.fps})`),
    result('codec', 'Codec posting', codecOk ? 'pass' : 'warn', `${info.videoCodec} ${info.pixFmt} (target h264 yuv420p)`),
    result('duration', 'Durasi (Q01, Q14)', durOk && inTarget ? 'pass' : 'warn', `${r1(info.duration)} s (target ${lo}–${hi} s, batas ${t.minDuration}–${t.maxDuration} s)`),
    result('audio', 'Ada audio', info.hasAudio ? 'pass' : 'fail', info.hasAudio ? 'stream audio ada' : 'tanpa audio (wajib narasi + musik + SFX)'),
  ];
}

export function checkAudio(loud: Loudness, silences: readonly Interval[], duration: number, t: QcThresholds): CheckResult[] {
  const off = Math.abs(loud.integrated - t.lufs);
  const lead = silences.find((s) => s.start <= 0.05);
  const leadSec = lead ? lead.end : 0;
  const gaps = silences.filter((s) => s.start > 0.05 && s.end < duration - t.endHold && s.end - s.start > 1.2);
  return [
    result('loudness', 'Loudness', Number.isNaN(loud.integrated) ? 'fail' : off <= t.lufsTolerance ? 'pass' : off <= t.lufsTolerance * 2 ? 'warn' : 'fail', `${r1(loud.integrated)} LUFS (target ${t.lufs} ±${t.lufsTolerance})`),
    result('true-peak', 'True peak', loud.truePeak <= t.maxTruePeak ? 'pass' : loud.truePeak <= 0 ? 'warn' : 'fail', `${r1(loud.truePeak)} dBTP (maks ${t.maxTruePeak}; di atas 0 = clipping)`),
    result('lead-silence', 'Suara mulai cepat (hook)', leadSec <= t.maxLeadSilence ? 'pass' : 'warn', `hening ${r1(leadSec)} s di awal (maks ${t.maxLeadSilence})`),
    result('gaps', 'Tanpa lubang suara', gaps.length === 0 ? 'pass' : 'warn', gaps.length ? `hening > 1,2 s di ${gaps.map((g) => `${r1(g.start)}–${r1(g.end)} s`).join(', ')}` : 'tidak ada'),
  ];
}

export interface VisualIntervals {
  black: Interval[];
  /** Frames practically identical (glitch-level freeze). */
  freeze: Interval[];
  /** Very low visual change (pacing). */
  still: Interval[];
}

export function checkVisual(v: VisualIntervals, duration: number, t: QcThresholds): CheckResult[] {
  const inBody = (i: Interval): boolean => i.start < duration - t.endHold;
  const black = v.black.filter((b) => b.end - b.start >= 0.05);
  const freezes = v.freeze.filter((f) => inBody(f) && f.end - f.start > t.maxFreeze);
  const stills = v.still.filter((s) => inBody(s) && s.end - s.start > t.maxStatic);
  const list = (xs: Interval[]): string => xs.map((x) => `${r1(x.start)}–${r1(x.end)} s`).join(', ');
  const median = medianGap(v.still.filter(inBody));
  return [
    result('black', 'Tanpa frame hitam', black.length ? 'fail' : 'pass', black.length ? `hitam di ${list(black)}` : 'tidak ada'),
    result('freeze', 'Tanpa gambar beku', freezes.length ? 'warn' : 'pass', freezes.length ? `beku > ${t.maxFreeze} s di ${list(freezes)}` : 'tidak ada'),
    result('pacing', `Visual berganti tiap ≤ ${t.maxStatic} s (Q15)`, stills.length ? 'warn' : 'pass', stills.length ? `nyaris statis di ${list(stills)}` : 'ritme visual terjaga'),
    result('rhythm', `Median jeda event ≤ ${t.maxMedianGap} s (Q15)`, Number.isNaN(median) || median > t.maxMedianGap ? 'warn' : 'pass', Number.isNaN(median) ? 'tidak ada data scene (tidak terukur)' : `median ${r1(median)} s`),
  ];
}

/** Median length of the gaps between visual events (NaN without gaps). */
export function medianGap(gaps: readonly Interval[]): number {
  const lengths = gaps.map((g) => g.end - g.start).sort((a, b) => a - b);
  if (lengths.length === 0) {
    return Number.NaN;
  }
  const mid = Math.floor(lengths.length / 2);
  return lengths.length % 2 ? lengths[mid] : (lengths[mid - 1] + lengths[mid]) / 2;
}

function normalise(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

/** Word error rate (substitutions + insertions + deletions) / reference words. */
export function wordErrorRate(reference: string, hypothesis: string): number {
  const ref = normalise(reference);
  const hyp = normalise(hypothesis);
  if (ref.length === 0) {
    return hyp.length ? 1 : 0;
  }
  let prev = Array.from({length: hyp.length + 1}, (_, j) => j);
  for (let i = 1; i <= ref.length; i++) {
    const row = [i];
    for (let j = 1; j <= hyp.length; j++) {
      row.push(Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (ref[i - 1] === hyp[j - 1] ? 0 : 1)));
    }
    prev = row;
  }
  return prev[hyp.length] / ref.length;
}

export function checkNarration(script: string, transcript: string, t: QcThresholds): CheckResult {
  const wer = wordErrorRate(script, transcript);
  const level: Level = wer <= t.maxWer ? 'pass' : wer <= t.maxWer * 2 ? 'warn' : 'fail';
  return result('narration', 'Narasi sesuai naskah', level, `WER ${(wer * 100).toFixed(0)}% (maks ${Math.round(t.maxWer * 100)}%)`);
}

/** Gaps between significant visual changes (scene score ≥ threshold), whole video. */
export function sceneGaps(scores: readonly number[], fps: number, threshold: number): Interval[] {
  const events = scores.flatMap((score, i) => (score >= threshold ? [i / fps] : []));
  const marks = [0, ...events, scores.length / fps];
  return marks.slice(1).map((end, i) => ({start: marks[i], end})).filter((g) => g.end > g.start);
}

export interface TextItem {
  id: string;
  text: string;
  /** Frames. */
  from: number;
  duration: number;
}

/** Frames of a sticker's entrance + exit animation (S3 pop/slam ≈ 8–9 f, whip out 5 f): not reading time. */
const TEXT_ANIM_FRAMES = 14;

/** Seconds a text needs once it has landed: max(25 f, 0.3 s + 0.06 s per letter) (Q19, repo motion rule). */
export function holdNeeded(text: string, fps: number, t: QcThresholds): number {
  return Math.max(t.minHoldFrames / fps, 0.3 + 0.06 * text.replace(/\s/g, '').length);
}

/** On-screen text: few words per element (Q18), long enough on screen to read (Q19). Both are "must" rules. */
export function checkTexts(texts: readonly TextItem[], fps: number, t: QcThresholds): CheckResult[] {
  const wordy = texts.filter((x) => normalise(x.text).length > t.maxWords);
  const brief = texts.filter((x) => (x.duration - TEXT_ANIM_FRAMES) / fps < holdNeeded(x.text, fps, t));
  return [
    result('text-words', `Teks ≤ ${t.maxWords} kata per elemen (Q18)`, wordy.length ? 'fail' : 'pass', wordy.length ? wordy.map((x) => `${x.id} (${normalise(x.text).length} kata)`).join(', ') : `${texts.length} elemen teks OK`),
    result(
      'text-hold',
      'Teks tampil cukup lama dibaca (Q19)',
      brief.length ? 'fail' : 'pass',
      brief.length ? brief.map((x) => `${x.id} (${r1((x.duration - TEXT_ANIM_FRAMES) / fps)} s, perlu ${r1(holdNeeded(x.text, fps, t))} s)`).join(', ') : 'semua cukup lama',
    ),
  ];
}

export interface MaskFrame {
  /** Seconds. */
  t: number;
  /** Text-mask pixels inside the Reels UI (top, bottom, sides, button column). */
  ui: number;
  /** Text-mask pixels outside the default text area but not in the UI. */
  outside: number;
}

/** Frames that belong to runs of at least `minRun` consecutive hits (single hits = text whipping past). */
function persistent(frames: readonly MaskFrame[], hit: (f: MaskFrame) => boolean, minRun: number): {kept: MaskFrame[]; transient: number} {
  const kept: MaskFrame[] = [];
  let run: MaskFrame[] = [];
  let transient = 0;
  const flush = (): void => {
    if (run.length >= minRun) {
      kept.push(...run);
    } else {
      transient += run.length;
    }
    run = [];
  };
  for (const f of frames) {
    if (hit(f)) {
      run.push(f);
    } else {
      flush();
    }
  }
  flush();
  return {kept, transient};
}

/** Text boxes from the QC-mask render against the safe zone (references/safe-zone.md (video-maker skill)). */
export function checkMask(frames: readonly MaskFrame[], t: QcThresholds): CheckResult[] {
  const ui = persistent(frames, (f) => f.ui > t.maskPixels, t.maskMinRun);
  const outside = persistent(frames, (f) => f.outside > t.maskPixels, t.maskMinRun);
  const list = (xs: MaskFrame[]): string => `${xs.slice(0, 8).map((f) => r1(f.t)).join(', ')}${xs.length > 8 ? ` … (${xs.length})` : ''} s`;
  const note = (n: number): string => (n ? `; ${n} sampel transien (teks lewat saat transisi) diabaikan` : '');
  if (frames.length === 0) {
    return [result('safe-zone', 'Teks di luar UI Reels', 'fail', 'QC mask tanpa frame: safe zone tidak bisa dicek')];
  }
  return [
    result('safe-zone', 'Teks di luar UI Reels', ui.kept.length ? 'fail' : 'pass', ui.kept.length ? `teks masuk zona UI di ${list(ui.kept)}` : `${frames.length} frame dicek${note(ui.transient)}`),
    result('text-area', 'Teks di area teks default', outside.kept.length ? 'warn' : 'pass', outside.kept.length ? `di luar x 60–945 / y 250–1450 di ${list(outside.kept)}` : `semua di dalam${note(outside.transient)}`),
  ];
}

export interface TimedWord {
  word: string;
  /** Seconds. */
  start: number;
  end: number;
}

/** Narration speed in words per minute over the spoken span (first word start → last word end). */
export function paceWpm(words: readonly TimedWord[]): number {
  if (words.length < 2) {
    return 0;
  }
  const span = words[words.length - 1].end - words[0].start;
  return span > 0 ? (words.length / span) * 60 : 0;
}

/** Tempo factor that brings a narration into [low, high] wpm (aiming `margin` inside the band); 1 when already inside. */
export function tempoForPace(wpm: number, low: number, high: number, margin = 3): number {
  if (wpm <= 0 || (wpm >= low && wpm <= high)) {
    return 1;
  }
  return wpm < low ? (low + margin) / wpm : (high - margin) / wpm;
}

/** Q25: VO 135–160 words/min (target); warn below 115 or above 165. */
export function checkPace(words: readonly TimedWord[], t: QcThresholds): CheckResult {
  const wpm = paceWpm(words);
  const [low, high] = t.paceTarget;
  const [warnLow, warnHigh] = t.paceWarn;
  if (!Number.isFinite(wpm) || wpm <= 0) {
    return result('pace', 'Kecepatan VO (Q25)', 'warn', 'kecepatan tidak terukur (waktu kata transkrip tidak valid)');
  }
  const level: Level = wpm < warnLow || wpm > warnHigh ? 'warn' : 'pass';
  const note = wpm >= low && wpm <= high ? 'dalam target' : 'di luar target, masih wajar';
  return result('pace', 'Kecepatan VO (Q25)', level, `${Math.round(wpm)} kata/menit, ${note} (target ${low}–${high}, peringatan < ${warnLow} / > ${warnHigh})`);
}

export interface PromoQc {
  /** First frame of the call to action and the video's last frame (exclusive). */
  cta?: {from: number; to: number};
  /** Seconds where the project name is first said or shown. */
  projectAt?: number;
  /** SFX cue frames. */
  sfx?: number[];
}

/** Hook (Q05, Q06, Q09), one CTA (Q13) and SFX density (Q29) from the composition's plan. */
export function checkStructure(q: PromoQc, texts: readonly TextItem[], firstWordSec: number, fps: number, total: number, t: QcThresholds): CheckResult[] {
  const firstText = texts.length ? Math.min(...texts.map((x) => x.from)) / fps : Number.POSITIVE_INFINITY;
  const sfxEarly = (q.sfx ?? []).some((f) => f <= 6);
  const out = [
    result('hook-sound', 'Suara hook ≤ 0,5 s (Q05)', firstWordSec <= 0.5 || sfxEarly ? 'pass' : 'fail', `kata VO pertama ${r1(firstWordSec)} s${sfxEarly ? ', SFX di frame awal' : ''}`),
    result('hook-text', 'Teks hook ≤ 1 s (Q06)', firstText <= t.hookTextSec ? 'pass' : 'warn', Number.isFinite(firstText) ? `teks pertama ${r1(firstText)} s` : 'tidak ada teks'),
  ];
  if (q.projectAt !== undefined) {
    out.push(result('project-early', 'Nama proyek ≤ 5 s (Q09)', q.projectAt <= t.projectSec ? 'pass' : 'fail', `nama proyek di ${r1(q.projectAt)} s`));
  }
  if (q.cta) {
    const lead = (total - q.cta.from) / fps;
    const ok = lead >= t.ctaLeadSec && (q.cta.to - q.cta.from) / fps >= t.ctaMinSec;
    out.push(result('cta', 'Satu CTA, ≥ 3 s sebelum akhir (Q13)', ok ? 'pass' : 'fail', `CTA mulai ${r1(q.cta.from / fps)} s, ${r1(lead)} s sebelum akhir`));
  }
  if (q.sfx) {
    const perSec = q.sfx.length / (total / fps);
    out.push(result('sfx-density', 'SFX ≤ 1 per 1,5 s (Q29)', perSec <= 1 / 1.5 + 1e-9 ? 'pass' : 'warn', `${q.sfx.length} SFX dalam ${r1(total / fps)} s (${r1(perSec * 1.5)} per 1,5 s)`));
  }
  return out;
}

/** Q27: music under the voice by 8–12 LU (fail < 6, warn outside 8–15). Integrated loudness of each stem. */
export function checkMusicGap(voiceLufs: number, musicLufs: number, t: QcThresholds): CheckResult {
  const gap = voiceLufs - musicLufs;
  const level: Level = Number.isNaN(gap) || gap < t.musicGapFail ? 'fail' : gap < t.musicGap[0] || gap > t.musicGapWarn ? 'warn' : 'pass';
  return result('music-gap', 'Musik di bawah VO (Q27)', level, `selisih ${r1(gap)} LU (VO ${r1(voiceLufs)}, musik ${r1(musicLufs)} LUFS; target ${t.musicGap[0]}–${t.musicGap[1]})`);
}

type Rgb = [number, number, number];

/** "#RRGGBB" or "rgba(r, g, b, a)" → rgb 0–255 and alpha 0–1. */
export function parseColor(color: string): {rgb: Rgb; alpha: number} {
  const hex = /^#([0-9a-f]{6})$/i.exec(color.trim());
  if (hex) {
    const n = parseInt(hex[1], 16);
    return {rgb: [(n >> 16) & 255, (n >> 8) & 255, n & 255], alpha: 1};
  }
  const fn = /^rgba?\(([^)]+)\)$/i.exec(color.trim());
  if (fn) {
    const [r, g, b, a] = fn[1].split(',').map((v) => Number(v.trim()));
    return {rgb: [r, g, b], alpha: Number.isFinite(a) ? a : 1};
  }
  throw new Error(`Unsupported colour "${color}"`);
}

/** A colour (possibly translucent) composited over an opaque one. */
export function over(top: string, under: string): Rgb {
  const t = parseColor(top);
  const u = parseColor(under).rgb;
  return t.rgb.map((v, i) => v * t.alpha + u[i] * (1 - t.alpha)) as Rgb;
}

const channel = (v: number): number => {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

/** WCAG contrast ratio between two opaque colours (1–21). */
export function contrastRatio(a: Rgb, b: Rgb): number {
  const lum = (c: Rgb): number => 0.2126 * channel(c[0]) + 0.7152 * channel(c[1]) + 0.0722 * channel(c[2]);
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export function summarize(results: readonly CheckResult[]): {level: Level; pass: number; warn: number; fail: number} {
  const count = (l: Level): number => results.filter((r) => r.level === l).length;
  const fail = count('fail');
  const warn = count('warn');
  return {level: fail ? 'fail' : warn ? 'warn' : 'pass', pass: count('pass'), warn, fail};
}
