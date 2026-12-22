/**
 * Render several stills of one composition with a single bundle, plus a labelled contact sheet.
 *   npm run stills -- --comp StyleDemo --frames 60,300,900 --out analysis/demo/stills [--scale 0.5] [--cols 3] [--props p.json]
 * Frames may also be given in seconds with an "s" suffix (e.g. 12.5s).
 */
import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {renderStill, selectComposition} from '@remotion/renderer';
import {withBundle} from './lib/bundle.ts';

function flag(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function parseFrames(list: string, fps: number): number[] {
  return list.split(',').map((raw) => {
    const s = raw.trim();
    const value = s.endsWith('s') ? Math.round(Number(s.slice(0, -1)) * fps) : Number(s);
    if (!Number.isFinite(value) || value < 0) {
      throw new Error(`Bad frame "${raw}"`);
    }
    return value;
  });
}

/** xstack graph: every still labelled with its frame number, laid out `cols` wide (black where empty). */
function sheetGraph(files: readonly string[], cols: number): string {
  const offset = (n: number, unit: string): string => (n === 0 ? '0' : Array.from({length: n}, () => unit).join('+'));
  const labelled = files.map((f, i) => `[${i}:v]drawtext=text='${f.match(/_(\d+)\.png$/)?.[1] ?? i}':x=12:y=12:fontsize=28:fontcolor=white:box=1:boxcolor=black@0.6[v${i}]`);
  const layout = files.map((_, i) => `${offset(i % cols, 'w0')}_${offset(Math.floor(i / cols), 'h0')}`).join('|');
  return [...labelled, `${files.map((_, i) => `[v${i}]`).join('')}xstack=inputs=${files.length}:layout=${layout}:fill=black[out]`].join(';');
}

async function main(): Promise<void> {
  const comp = flag('comp');
  const list = flag('frames');
  const out = resolve(flag('out') ?? 'out/stills');
  if (!comp || !list) {
    throw new Error('Usage: --comp <id> --frames a,b,c [--out dir] [--scale 0.5] [--cols 3]');
  }
  const scale = Number(flag('scale') ?? '0.5');
  const cols = Number(flag('cols') ?? '3');
  const propsFile = flag('props');
  const inputProps = propsFile ? (JSON.parse(readFileSync(propsFile, 'utf8')) as Record<string, unknown>) : {};
  mkdirSync(out, {recursive: true});
  const files = await withBundle(async (serveUrl) => {
    const composition = await selectComposition({serveUrl, id: comp, inputProps});
    const frames = parseFrames(list, composition.fps);
    const written: string[] = [];
    for (const frame of frames) {
      if (frame >= composition.durationInFrames) {
        throw new Error(`frame ${frame} is past the end (${composition.durationInFrames})`);
      }
      const file = join(out, `${comp}_${String(frame).padStart(5, '0')}.png`);
      await renderStill({composition, serveUrl, frame, output: file, scale, inputProps});
      written.push(file);
      process.stdout.write(`still ${frame} (${(frame / composition.fps).toFixed(2)} s)\n`);
    }
    return written;
  });
  if (files.length > 1) {
    const sheet = join(out, `${comp}_sheet.png`);
    execFileSync('ffmpeg', ['-y', '-v', 'error', ...files.flatMap((f) => ['-i', f]), '-filter_complex', sheetGraph(files, cols), '-map', '[out]', '-frames:v', '1', sheet]);
    process.stdout.write(`sheet ${sheet}\n`);
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`Error: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
