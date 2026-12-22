#!/usr/bin/env node
/**
 * Transcribe footage with ElevenLabs Speech-to-Text (word timestamps).
 *
 *   npm run transcribe -- --out-dir analysis/<slug>/stt [--lang id] [--model scribe_v2] [--diarize] [--force] <file> [file...]
 *
 * Per input: <name>.stt.json (raw response), <name>.words.json ([{word,start,end}]), <name>.txt.
 * Audio is extracted with ffmpeg first (mono mp3), so only sound is uploaded. The source file is never modified.
 * Reads ELEVENLABS_API_KEY from the environment or .env.
 */
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {basename, extname, join, resolve} from 'node:path';
import {parseTranscript} from '../src/lib/transcript.ts';

const ENDPOINT = 'https://api.elevenlabs.io/v1/speech-to-text';

function flag(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  const value = i >= 0 ? process.argv[i + 1] : undefined;
  return value && !value.startsWith('--') ? value : undefined;
}

function inputs(): string[] {
  const valued = new Set(['--out-dir', '--lang', '--model']);
  const args = process.argv.slice(2);
  return args.filter((a, i) => !a.startsWith('--') && !valued.has(args[i - 1] ?? ''));
}

function apiKey(): string {
  if (existsSync('.env')) {
    process.loadEnvFile('.env');
  }
  const key = process.env.ELEVENLABS_API_KEY?.trim();
  if (!key) {
    throw new Error('ELEVENLABS_API_KEY belum di-set (skill voiceover).');
  }
  return key;
}

function extractAudio(input: string, out: string): void {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', input, '-vn', '-ac', '1', '-ar', '44100', '-b:a', '128k', out], {encoding: 'utf8'});
  if (r.status !== 0) {
    throw new Error(`ffmpeg could not extract audio from ${input}: ${r.stderr}`);
  }
}

async function transcribeOne(input: string, outDir: string, key: string): Promise<void> {
  const name = basename(input, extname(input)).replace(/[^A-Za-z0-9._-]+/g, '_');
  const rawPath = join(outDir, `${name}.stt.json`);
  if (existsSync(rawPath) && !process.argv.includes('--force')) {
    process.stdout.write(`skip ${name} (exists)\n`);
    return;
  }
  // An .mp3 input that already sits in outDir would be its own ffmpeg output and get truncated mid-read.
  const plain = join(outDir, `${name}.mp3`);
  const audio = resolve(plain) === resolve(input) ? join(outDir, `${name}.upload.mp3`) : plain;
  extractAudio(input, audio);
  const form = new FormData();
  form.append('model_id', flag('model') ?? 'scribe_v2');
  form.append('timestamps_granularity', 'word');
  form.append('tag_audio_events', 'true');
  form.append('diarize', process.argv.includes('--diarize') ? 'true' : 'false');
  form.append('language_code', flag('lang') ?? 'id');
  form.append('file', new Blob([readFileSync(audio)], {type: 'audio/mpeg'}), `${name}.mp3`);
  const res = await fetch(ENDPOINT, {method: 'POST', headers: {'xi-api-key': key}, body: form});
  const body = await res.text();
  if (!res.ok) {
    throw new Error(`ElevenLabs ${res.status} ${res.statusText}: ${body.slice(0, 400)}`);
  }
  const json: unknown = JSON.parse(body);
  const t = parseTranscript(json);
  writeFileSync(rawPath, `${JSON.stringify(json, null, 2)}\n`);
  writeFileSync(join(outDir, `${name}.words.json`), `${JSON.stringify(t.words, null, 2)}\n`);
  writeFileSync(join(outDir, `${name}.txt`), `${t.text}\n`);
  process.stdout.write(`${name} [${t.language}] ${t.words.length} words: ${t.text}\n`);
}

async function main(): Promise<void> {
  const outDir = flag('out-dir');
  const files = inputs();
  if (!outDir || files.length === 0) {
    throw new Error('Usage: --out-dir <dir> [--lang id] [--model scribe_v2] [--diarize] [--force] <file> [file...]');
  }
  const missing = files.filter((f) => !existsSync(f));
  if (missing.length > 0) {
    throw new Error(`Not found: ${missing.join(', ')}`);
  }
  mkdirSync(outDir, {recursive: true});
  const key = apiKey();
  for (const f of files) {
    await transcribeOne(f, outDir, key);
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`Error: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
