/**
 * Composition → MP4, in parts. A finished part is kept, so when the sandbox stops the command, running it again
 * continues where it stopped. Changing the source, the assets or the props starts over.
 *   node chat/render.mjs --comp ReelsExample --out /mnt/user-data/outputs/video.mp4 [--props p.json] [--part 150] [--crf 18]
 */
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {renderMedia, selectComposition} from '@remotion/renderer';
import {browser, concurrency, filesIn, flag, inputProps, run, withProject} from './project.mjs';

/** Claude chat hands over files up to 30 MB. */
const MAX_BYTES = 29 * 1024 * 1024;
const SMALLER_CRF = [21, 24, 27, 30];

const ffmpeg = (...args) => execFileSync('ffmpeg', ['-y', '-v', 'error', ...args]);

function fingerprint(settings) {
  const hash = createHash('sha256').update(JSON.stringify(settings));
  for (const file of [...filesIn('src'), ...filesIn('public')]) hash.update(file).update(readFileSync(file));
  return hash.digest('hex').slice(0, 12);
}

async function renderParts({serveUrl, composition, dir, part, crf, shared}) {
  const total = composition.durationInFrames;
  const starts = Array.from({length: Math.ceil(total / part)}, (_, i) => i * part);
  const files = [];
  for (const [i, from] of starts.entries()) {
    const file = join(dir, `part_${String(i).padStart(3, '0')}.mov`);
    files.push(file);
    if (existsSync(file)) continue;
    const began = Date.now();
    const unfinished = file.replace('.mov', '.tmp.mov');
    await renderMedia({
      serveUrl, composition, codec: 'h264', audioCodec: 'pcm-16', enforceAudioTrack: true, outputLocation: unfinished,
      frameRange: [from, Math.min(from + part, total) - 1], crf, imageFormat: 'jpeg', jpegQuality: 92,
      pixelFormat: 'yuv420p', colorSpace: 'bt709', concurrency, ...shared,
    });
    renameSync(unfinished, file);
    process.stdout.write(`Part ${i + 1}/${starts.length} done in ${((Date.now() - began) / 1000).toFixed(1)} s\n`);
  }
  return files;
}

function joinParts(files, dir, out) {
  const list = join(dir, 'parts.txt');
  writeFileSync(list, files.map((file) => `file '${resolve(file).replaceAll('\\', '/')}'\n`).join(''));
  const source = ['-f', 'concat', '-safe', '0', '-i', list];
  const audio = ['-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart'];
  ffmpeg(...source, '-c:v', 'copy', ...audio, out);
  for (const crf of SMALLER_CRF) {
    if (statSync(out).size <= MAX_BYTES) return;
    process.stdout.write(`${(statSync(out).size / 1048576).toFixed(1)} MB is over the chat limit, encoding smaller (crf ${crf})\n`);
    ffmpeg(...source, '-c:v', 'libx264', '-preset', 'medium', '-crf', String(crf), '-pix_fmt', 'yuv420p', ...audio, out);
  }
}

run(async () => {
  const id = flag('comp');
  const out = flag('out');
  if (!id || !out) throw new Error('Usage: --comp <id> --out <file.mp4> [--props file.json] [--part 150] [--crf 18]');
  const crf = Number(flag('crf', '18'));
  const part = Number(flag('part', '150'));
  const props = inputProps();
  const dir = join('out', 'parts', `${id}-${fingerprint({id, crf, part, props})}`);
  mkdirSync(dir, {recursive: true});
  mkdirSync(dirname(resolve(out)), {recursive: true});
  const shared = {inputProps: props, ...browser()};
  const began = Date.now();
  const files = await withProject(async (serveUrl) => {
    const composition = await selectComposition({serveUrl, id, ...shared});
    return renderParts({serveUrl, composition, dir, part, crf, shared});
  });
  joinParts(files, dir, out);
  const info = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,width,height,pix_fmt,nb_frames:format=duration', '-of', 'compact', out], {encoding: 'utf8'});
  process.stdout.write(`${out} (${(statSync(out).size / 1048576).toFixed(1)} MB, ${((Date.now() - began) / 1000).toFixed(0)} s)\n${info}`);
});
