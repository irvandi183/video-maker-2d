#!/usr/bin/env node
/**
 * ElevenLabs narration via API key (no MCP). Runs with Node 24 type stripping.
 *
 *   npm run tts -- estimate --input <narration.json>
 *   npm run tts -- voices
 *   npm run tts -- library [--lang id] [--gender female] [--use-case advertisement] [--search "..."] [--limit 20] [--save file.json]
 *   npm run tts -- say   --text "..." | --file <script.txt>  --out <file.mp3> [--voice <id>] [--timestamps]
 *   npm run tts -- batch --input <narration.json> --out-dir public/audio/<slug> [--voice <id>] [--force]
 *   npm run tts -- sfx   --text "soft whoosh" --out <file.mp3> [--duration 1.5]
 *   npm run tts -- sfx-kit [--input src/audio/sfx-kit.json] [--out-dir public/audio/sfx] [--force]
 *   npm run tts -- music --preset warm-acoustic | --prompt "..." --seconds 30 --out <file.mp3> [--vocals]
 *
 * Common flags: --model eleven_v4 (default; supports [audio tags])  --stability 0.4  --similarity 0.75
 *               --format mp3_44100_128  --lang id
 *               (multilingual_v2 / v3 only: --style 0.3  --speed 1.0  --speaker-boost)
 * Writing VO with audio tags: references/vo-guide.md (video-maker skill)
 * Reads ELEVENLABS_API_KEY (+ optional ELEVENLABS_VOICE_ID) from the environment or .env.
 */
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {
  alignmentToWords,
  ELEVENLABS_BASE,
  estimateSeconds,
  hasAudioTags,
  parseAlignment,
  parseNarrationScript,
  parseRangeSetting,
  parseSfxKit,
  parseUnitSetting,
  supportsAudioTags,
  supportsStyleSettings,
  ttsEndpoint,
} from '../src/lib/narration.ts';
import type {NarrationLine, WordTiming} from '../src/lib/narration.ts';
import {musicRequestBody, parseMusicPresets} from '../src/lib/music.ts';

type Flags = Record<string, string | true>;

interface SynthOptions {
  voice: string;
  model: string;
  format: string;
  lang?: string;
  timestamps: boolean;
  stability?: number;
  similarity?: number;
  /** Older models only (multilingual_v2 / v3). */
  style?: number;
  speed?: number;
  speakerBoost?: boolean;
}

interface SynthResult {
  audio: Buffer;
  words: WordTiming[] | null;
}

// eleven_v4: audio tags, Indonesian, Voice Library/PVC voices (see references/vo-guide.md (video-maker skill)).
const DEFAULTS = {model: 'eleven_v4', format: 'mp3_44100_128'} as const;

// ---------- args & env ----------

function parseFlags(argv: string[]): {command: string; flags: Flags} {
  const [command = 'help', ...rest] = argv;
  const entries = rest.flatMap((token, i): [string, string | true][] => {
    if (!token.startsWith('--')) {
      return [];
    }
    const next = rest[i + 1];
    return [[token.slice(2), next !== undefined && !next.startsWith('--') ? next : true]];
  });
  return {command, flags: Object.fromEntries(entries)};
}

function optional(flags: Flags, key: string): string | undefined {
  const value = flags[key];
  return typeof value === 'string' ? value : undefined;
}

function required(flags: Flags, key: string, hint: string): string {
  const value = optional(flags, key);
  if (!value) {
    throw new Error(`Missing --${key} (${hint})`);
  }
  return value;
}

function loadEnv(): void {
  if (existsSync('.env')) {
    process.loadEnvFile('.env');
  }
}

function apiKey(): string {
  const key = process.env.ELEVENLABS_API_KEY?.trim();
  if (!key) {
    throw new Error('ELEVENLABS_API_KEY belum di-set. Salin .env.example ke .env lalu isi key-nya (skill voiceover).');
  }
  return key;
}

function synthOptions(flags: Flags, voiceOverride?: string): SynthOptions {
  const voice = voiceOverride ?? optional(flags, 'voice') ?? process.env.ELEVENLABS_VOICE_ID?.trim();
  if (!voice) {
    throw new Error('Voice belum dipilih: pakai --voice <id> atau isi ELEVENLABS_VOICE_ID (lihat `npm run tts -- voices`).');
  }
  const format = optional(flags, 'format') ?? DEFAULTS.format;
  if (!format.startsWith('mp3_')) {
    throw new Error(`Only mp3 output formats are supported (got "${format}")`);
  }
  return {
    voice,
    format,
    model: optional(flags, 'model') ?? DEFAULTS.model,
    lang: optional(flags, 'lang'),
    timestamps: flags.timestamps === true,
    stability: parseUnitSetting('stability', optional(flags, 'stability')),
    similarity: parseUnitSetting('similarity', optional(flags, 'similarity')),
    style: parseUnitSetting('style', optional(flags, 'style')),
    speed: parseRangeSetting('speed', optional(flags, 'speed'), 0.7, 1.2),
    speakerBoost: flags['speaker-boost'] === true ? true : undefined,
  };
}

function voiceSettings(options: SynthOptions): Record<string, number | boolean> | undefined {
  const usesStyle = options.style !== undefined || options.speed !== undefined || options.speakerBoost !== undefined;
  if (usesStyle && !supportsStyleSettings(options.model)) {
    throw new Error(`${options.model} hanya mendukung --stability & --similarity (style/speed/speaker-boost untuk model lain).`);
  }
  const candidates: [string, number | boolean | undefined][] = [
    ['stability', options.stability],
    ['similarity_boost', options.similarity],
    ['style', options.style],
    ['speed', options.speed],
    ['use_speaker_boost', options.speakerBoost],
  ];
  const entries = candidates.filter((entry): entry is [string, number | boolean] => entry[1] !== undefined);
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

// ---------- API ----------

async function call(url: string, body?: unknown, accept = 'application/json'): Promise<Response> {
  const response = await fetch(url, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {'xi-api-key': apiKey(), 'Content-Type': 'application/json', Accept: accept},
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 400);
    throw new Error(`ElevenLabs ${response.status} ${response.statusText}: ${detail}`);
  }
  return response;
}

async function synthesize(text: string, options: SynthOptions): Promise<SynthResult> {
  if (hasAudioTags(text) && !supportsAudioTags(options.model)) {
    throw new Error(`Teks berisi [audio tag], tapi model ${options.model} akan membacanya keras. Pakai --model eleven_v4.`);
  }
  const url = ttsEndpoint(options.voice, {timestamps: options.timestamps, outputFormat: options.format});
  const settings = voiceSettings(options);
  const payload = {
    text,
    model_id: options.model,
    ...(options.lang ? {language_code: options.lang} : {}),
    ...(settings ? {voice_settings: settings} : {}),
  };
  if (!options.timestamps) {
    const response = await call(url, payload, 'audio/mpeg');
    return {audio: Buffer.from(await response.arrayBuffer()), words: null};
  }
  const json: unknown = await (await call(url, payload)).json();
  if (typeof json !== 'object' || json === null || typeof (json as {audio_base64?: unknown}).audio_base64 !== 'string') {
    throw new Error('Unexpected with-timestamps response (no audio_base64)');
  }
  const {audio_base64: audio, alignment} = json as {audio_base64: string; alignment: unknown};
  return {audio: Buffer.from(audio, 'base64'), words: alignmentToWords(parseAlignment(alignment))};
}

// ---------- files ----------

function writeFile(path: string, data: string | Buffer): void {
  mkdirSync(dirname(path), {recursive: true});
  writeFileSync(path, data);
}

function audioDuration(file: string): number {
  const result = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], {encoding: 'utf8'});
  if (result.status !== 0) {
    throw new Error(`ffprobe failed on ${file}: ${result.stderr || result.error?.message}`);
  }
  return Math.round(Number(result.stdout.trim()) * 1000) / 1000;
}

function readScript(flags: Flags): NarrationLine[] {
  const input = required(flags, 'input', 'path to narration.json');
  return parseNarrationScript(JSON.parse(readFileSync(input, 'utf8')) as unknown);
}

// ---------- commands ----------

function estimate(flags: Flags): void {
  const lines = readScript(flags);
  const rows = lines.map((l) => ({id: l.id, seconds: estimateSeconds(l.text)}));
  const total = rows.reduce((sum, r) => sum + r.seconds, 0);
  rows.forEach((r) => process.stdout.write(`${r.id.padEnd(24)} ~${r.seconds.toFixed(1)}s\n`));
  process.stdout.write(`${'TOTAL'.padEnd(24)} ~${total.toFixed(1)}s (estimate, ±20%)\n`);
}

async function voices(): Promise<void> {
  const json: unknown = await (await call(`${ELEVENLABS_BASE}/v1/voices`)).json();
  const list = (json as {voices?: unknown}).voices;
  if (!Array.isArray(list)) {
    throw new Error('Unexpected /v1/voices response');
  }
  list.forEach((v: {voice_id?: string; name?: string; category?: string; labels?: Record<string, string>}) => {
    const labels = Object.values(v.labels ?? {}).join(', ');
    process.stdout.write(`${v.voice_id ?? '?'}  ${(v.name ?? '').padEnd(28)} [${v.category ?? '-'}] ${labels}\n`);
  });
}

interface SharedVoice {
  voice_id?: string;
  public_owner_id?: string;
  name?: string;
  gender?: string;
  age?: string;
  accent?: string;
  locale?: string;
  use_case?: string;
  descriptive?: string;
  usage_character_count_1y?: number;
  preview_url?: string;
}

const LIBRARY_FILTERS: readonly [flag: string, param: string][] = [
  ['lang', 'language'],
  ['gender', 'gender'],
  ['age', 'age'],
  ['accent', 'accent'],
  ['use-case', 'use_cases'],
  ['search', 'search'],
  ['sort', 'sort'],
];

/** Search the public Voice Library (read-only; does not add voices to the account). */
async function library(flags: Flags): Promise<void> {
  const entries = LIBRARY_FILTERS.flatMap(([flag, param]): [string, string][] => {
    const value = optional(flags, flag);
    return value ? [[param, value]] : [];
  });
  const params = new URLSearchParams([['page_size', optional(flags, 'limit') ?? '20'], ...entries]);
  const json: unknown = await (await call(`${ELEVENLABS_BASE}/v1/shared-voices?${params.toString()}`)).json();
  const list = (json as {voices?: unknown}).voices;
  if (!Array.isArray(list)) {
    throw new Error('Unexpected /v1/shared-voices response');
  }
  const save = optional(flags, 'save');
  if (save) {
    writeFile(resolve(save), JSON.stringify(list, null, 2));
  }
  (list as SharedVoice[]).forEach((v) => {
    const who = `${v.gender ?? '?'}/${v.age ?? '?'}`;
    const where = v.locale ?? v.accent ?? '?';
    const usage = v.usage_character_count_1y ? `${Math.round(v.usage_character_count_1y / 1e6)}M chars/yr` : '-';
    process.stdout.write(`${v.voice_id ?? '?'}  ${(v.name ?? '').slice(0, 40).padEnd(40)} ${who.padEnd(20)} ${where.padEnd(8)} ${(v.use_case ?? '-').padEnd(24)} ${(v.descriptive ?? '-').padEnd(12)} ${usage}\n`);
  });
}

async function say(flags: Flags): Promise<void> {
  const file = optional(flags, 'file');
  const text = optional(flags, 'text') ?? (file ? readFileSync(file, 'utf8').trim() : undefined);
  if (!text) {
    throw new Error('Missing --text "<kalimat>" or --file <script.txt>');
  }
  const out = resolve(required(flags, 'out', 'output .mp3 path'));
  const result = await synthesize(text, synthOptions(flags));
  writeFile(out, result.audio);
  if (result.words) {
    writeFile(out.replace(/\.mp3$/i, '.words.json'), JSON.stringify(result.words, null, 2));
  }
  process.stdout.write(`Saved ${out} (${audioDuration(out)}s)\n`);
}

async function batch(flags: Flags): Promise<void> {
  const lines = readScript(flags);
  const outDir = resolve(required(flags, 'out-dir', 'e.g. public/audio/<slug>'));
  const force = flags.force === true;
  let entries: {id: string; text: string; voice: string; file: string; words: string; duration: number}[] = [];
  for (const line of lines) {
    const options = {...synthOptions(flags, line.voice), timestamps: true};
    const file = join(outDir, `${line.id}.mp3`);
    const wordsFile = join(outDir, `${line.id}.words.json`);
    if (force || !existsSync(file)) {
      const result = await synthesize(line.text, options);
      writeFile(file, result.audio);
      writeFile(wordsFile, JSON.stringify(result.words ?? [], null, 2));
      process.stdout.write(`generated ${line.id}\n`);
    } else {
      process.stdout.write(`skipped   ${line.id} (exists, use --force to regenerate)\n`);
    }
    entries = [
      ...entries,
      {id: line.id, text: line.text, voice: options.voice, file: `${line.id}.mp3`, words: `${line.id}.words.json`, duration: audioDuration(file)},
    ];
  }
  const total = Math.round(entries.reduce((sum, e) => sum + e.duration, 0) * 1000) / 1000;
  const manifest = {
    generatedAt: new Date().toISOString(),
    model: optional(flags, 'model') ?? DEFAULTS.model,
    settings: {
      stability: parseUnitSetting('stability', optional(flags, 'stability')) ?? 'voice default',
      similarity: parseUnitSetting('similarity', optional(flags, 'similarity')) ?? 'voice default',
    },
    totalDuration: total,
    lines: entries,
  };
  writeFile(join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
  process.stdout.write(`Manifest: ${join(outDir, 'manifest.json')} (total ${total}s)\n`);
}

async function generateSfx(text: string, out: string, duration?: number): Promise<void> {
  const body = {text, ...(duration !== undefined ? {duration_seconds: duration} : {})};
  const response = await call(`${ELEVENLABS_BASE}/v1/sound-generation`, body, 'audio/mpeg');
  writeFile(out, Buffer.from(await response.arrayBuffer()));
}

async function sfx(flags: Flags): Promise<void> {
  const text = required(flags, 'text', 'sound description, e.g. "soft whoosh"');
  const out = resolve(required(flags, 'out', 'output .mp3 path'));
  await generateSfx(text, out, parseRangeSetting('duration', optional(flags, 'duration'), 0.5, 30));
  process.stdout.write(`Saved ${out} (${audioDuration(out)}s)\n`);
}

/** Generate a whole SFX kit once; existing files are kept unless --force. */
async function sfxKit(flags: Flags): Promise<void> {
  const input = optional(flags, 'input') ?? 'src/audio/sfx-kit.json';
  const outDir = resolve(optional(flags, 'out-dir') ?? 'public/audio/sfx');
  const cues = parseSfxKit(JSON.parse(readFileSync(input, 'utf8')) as unknown);
  for (const cue of cues) {
    const out = join(outDir, `${cue.id}.mp3`);
    if (flags.force !== true && existsSync(out)) {
      process.stdout.write(`skipped   ${cue.id} (exists)\n`);
      continue;
    }
    await generateSfx(cue.text, out, cue.duration);
    process.stdout.write(`generated ${cue.id} (${audioDuration(out)}s)\n`);
  }
}

/** Backsound via Eleven Music. Uses a preset id from src/audio/music-prompts.json or a free --prompt. */
async function music(flags: Flags): Promise<void> {
  const presetId = optional(flags, 'preset');
  const presets = parseMusicPresets(JSON.parse(readFileSync('src/audio/music-prompts.json', 'utf8')) as unknown);
  const preset = presetId ? presets.find((p) => p.id === presetId) : undefined;
  if (presetId && !preset) {
    throw new Error(`Unknown --preset "${presetId}". Available: ${presets.map((p) => p.id).join(', ')}`);
  }
  const prompt = optional(flags, 'prompt') ?? preset?.prompt;
  if (!prompt) {
    throw new Error(`Missing --prompt "<description>" or --preset (${presets.map((p) => p.id).join(', ')})`);
  }
  const out = resolve(required(flags, 'out', 'output .mp3 path'));
  const seconds = optional(flags, 'seconds');
  const body = musicRequestBody({
    prompt,
    seconds: seconds === undefined ? undefined : Number(seconds),
    instrumental: flags.vocals !== true,
    model: optional(flags, 'model'),
  });
  const response = await call(`${ELEVENLABS_BASE}/v1/music`, body, 'audio/mpeg');
  writeFile(out, Buffer.from(await response.arrayBuffer()));
  process.stdout.write(`Saved ${out} (${audioDuration(out)}s, ${String(body.model_id)})\n`);
}

const HELP = 'Commands: estimate | voices | library | say | batch | sfx | sfx-kit | music  (see header of scripts/tts.ts)\n';

async function main(): Promise<void> {
  loadEnv();
  const {command, flags} = parseFlags(process.argv.slice(2));
  const commands: Record<string, () => void | Promise<void>> = {
    estimate: () => estimate(flags),
    voices: () => voices(),
    library: () => library(flags),
    say: () => say(flags),
    batch: () => batch(flags),
    sfx: () => sfx(flags),
    'sfx-kit': () => sfxKit(flags),
    music: () => music(flags),
  };
  const run = commands[command];
  if (!run) {
    process.stdout.write(HELP);
    return;
  }
  await run();
}

main().catch((error: unknown) => {
  process.stderr.write(`Error: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
