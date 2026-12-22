/**
 * Render a composition to MP4, optionally once per value of a prop, with a single bundle (deleted afterwards,
 * see scripts/lib/bundle.ts).
 *   npm run render:variants -- --comp MyIntro --out out/my-project --name "my-project_intro_{value}_v001.mp4" \
 *     [--prop font --values greatVibes,kaushan] [--props base.json] [--crf 18] [--alpha]
 *   --alpha renders ProRes 4444 with alpha (name it .mov); the composition must have a transparent background.
 */
import {mkdirSync, readFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {renderMedia, selectComposition} from '@remotion/renderer';
import {withBundle} from './lib/bundle.ts';

function flag(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function readProps(file: string | undefined): Record<string, unknown> {
  if (!file) {
    return {};
  }
  const parsed: unknown = JSON.parse(readFileSync(file, 'utf8'));
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error(`${file} must hold a JSON object`);
  }
  return parsed as Record<string, unknown>;
}

async function main(): Promise<void> {
  const comp = flag('comp');
  if (!comp) {
    throw new Error('Usage: --comp <id> [--out dir] [--name "x_{value}.mp4"] [--prop p --values a,b] [--props p.json] [--crf n]');
  }
  const prop = flag('prop');
  const values = flag('values')?.split(',').map((v) => v.trim()).filter(Boolean) ?? [''];
  const name = flag('name') ?? '{comp}_{value}.mp4';
  const out = resolve(flag('out') ?? 'out');
  const crf = Number(flag('crf') ?? '18');
  const alpha = process.argv.includes('--alpha');
  const base = readProps(flag('props'));
  mkdirSync(out, {recursive: true});
  await withBundle(async (serveUrl) => {
    for (const value of values) {
      const inputProps = prop && value ? {...base, [prop]: value} : base;
      const composition = await selectComposition({serveUrl, id: comp, inputProps});
      const file = join(out, name.replace('{comp}', comp).replace('{value}', value));
      await renderMedia(
        alpha
          ? {composition, serveUrl, codec: 'prores', proResProfile: '4444', pixelFormat: 'yuva444p10le', imageFormat: 'png', outputLocation: file, inputProps}
          : {composition, serveUrl, codec: 'h264', crf, outputLocation: file, inputProps},
      );
      process.stdout.write(`${file}\n`);
    }
  });
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
