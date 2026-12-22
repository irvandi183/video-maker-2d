/**
 * Single frames of a composition plus one contact sheet, to look at before rendering.
 *   node chat/stills.mjs --comp ReelsExample --frames 1.5s,5s,10s,13s [--out out/stills] [--props p.json] [--scale 0.4]
 */
import {execFileSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {renderStill, selectComposition} from '@remotion/renderer';
import {browser, flag, inputProps, run, withProject} from './project.mjs';

const COLUMNS = 4;

run(async () => {
  const id = flag('comp');
  const list = flag('frames');
  if (!id || !list) throw new Error('Usage: --comp <id> --frames 1.5s,120,10s [--out dir] [--props file.json]');
  const out = flag('out', 'out/stills');
  mkdirSync(out, {recursive: true});
  const shared = {inputProps: inputProps(), ...browser()};
  const files = await withProject(async (serveUrl) => {
    const composition = await selectComposition({serveUrl, id, ...shared});
    const written = [];
    for (const item of list.split(',')) {
      const frame = item.endsWith('s') ? Math.round(Number(item.slice(0, -1)) * composition.fps) : Number(item);
      if (!(frame >= 0 && frame < composition.durationInFrames)) throw new Error(`${item} is outside 0–${composition.durationInFrames - 1}`);
      const output = join(out, `${id}_${String(frame).padStart(5, '0')}.png`);
      await renderStill({serveUrl, composition, frame, output, scale: Number(flag('scale', '0.4')), ...shared});
      process.stdout.write(`${(frame / composition.fps).toFixed(2)} s → ${output}\n`);
      written.push(output);
    }
    return written;
  });
  const sheet = join(out, `${id}_sheet.png`);
  const columns = Math.min(COLUMNS, files.length);
  const filter = `${files.map((_, i) => `[${i}:v]`).join('')}concat=n=${files.length}:v=1,tile=${columns}x${Math.ceil(files.length / columns)}:padding=8`;
  execFileSync('ffmpeg', ['-y', '-v', 'error', ...files.flatMap((file) => ['-i', file]), '-filter_complex', filter, '-frames:v', '1', sheet]);
  process.stdout.write(`Sheet (left to right): ${sheet}\n`);
});
