#!/usr/bin/env node
/**
 * Build props for the `Captions` composition from a narration manifest (tts batch output).
 *
 *   npm run captions:build -- --manifest public/audio/<slug>/manifest.json --out props/<slug>-captions.json
 *                             [--format portrait|landscape|square] [--gap 0] [--accent "#F2B544"] [--combine 900] [--no-upper]
 *
 * Scenes are placed back to back (plus --gap seconds), matching narration placed the same way in CapCut.
 * Render: npx remotion render Captions out/<slug>_captions_v001.mov --props=props/<slug>-captions.json <alpha flags>
 */
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {buildCaptions, captionsEndMs} from '../src/lib/captions.ts';
import type {SceneWords} from '../src/lib/captions.ts';
import {isVideoFormat} from '../src/lib/formats.ts';
import type {WordTiming} from '../src/lib/narration.ts';

interface ManifestLine {
  id: string;
  duration: number;
  words: string;
}

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  const value = i >= 0 ? process.argv[i + 1] : undefined;
  return value && !value.startsWith('--') ? value : undefined;
}

function main(): void {
  const manifestPath = arg('manifest');
  const out = arg('out');
  if (!manifestPath || !out) {
    throw new Error('Usage: --manifest <manifest.json> --out <props.json> [--format portrait] [--gap 0] [--accent "#F2B544"]');
  }
  const format = arg('format') ?? 'portrait';
  if (!isVideoFormat(format)) {
    throw new Error(`--format must be portrait, landscape or square (got "${format}")`);
  }
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {lines?: ManifestLine[]};
  if (!Array.isArray(manifest.lines) || manifest.lines.length === 0) {
    throw new Error('Manifest has no lines (generate it with `npm run tts -- batch`)');
  }
  const base = dirname(resolve(manifestPath));
  const scenes: SceneWords[] = manifest.lines.map((line) => {
    const wordsPath = join(base, line.words);
    if (!existsSync(wordsPath)) {
      throw new Error(`Missing word timings for ${line.id}: ${wordsPath}`);
    }
    return {id: line.id, duration: line.duration, words: JSON.parse(readFileSync(wordsPath, 'utf8')) as WordTiming[]};
  });
  const captions = buildCaptions(scenes, Number(arg('gap') ?? 0));
  const props = {
    captions,
    format,
    accent: arg('accent') ?? '#F2B544',
    uppercase: !process.argv.includes('--no-upper'),
    background: 'transparent',
    combineMs: Number(arg('combine') ?? 900),
  };
  const outPath = resolve(out);
  mkdirSync(dirname(outPath), {recursive: true});
  writeFileSync(outPath, JSON.stringify(props, null, 2));
  process.stdout.write(`Captions: ${captions.length} words, ${(captionsEndMs(captions) / 1000).toFixed(2)}s → ${outPath}\n`);
}

try {
  main();
} catch (error: unknown) {
  process.stderr.write(`Error: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
