import {mkdirSync, mkdtempSync, rmSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {bundle} from '@remotion/bundler';

/**
 * Where render scripts bundle the Remotion project: on the project drive, one fresh folder per run. Remotion's
 * default is a new folder in the OS temp dir that is never deleted, and each one holds a copy of public/
 * (≈ 0.5 GB), so leftovers fill the system drive within weeks.
 */
export const BUNDLE_ROOT = resolve('node_modules/.cache/remotion-bundles');

/** Bundles `src/index.ts`, runs `use` with the serve URL, then deletes the bundle (also when `use` throws). */
export async function withBundle<T>(use: (serveUrl: string) => Promise<T>): Promise<T> {
  mkdirSync(BUNDLE_ROOT, {recursive: true});
  const outDir = mkdtempSync(join(BUNDLE_ROOT, 'run-'));
  try {
    const serveUrl = await bundle({entryPoint: resolve('src/index.ts'), outDir});
    return await use(serveUrl);
  } finally {
    rmSync(outDir, {recursive: true, force: true});
  }
}
