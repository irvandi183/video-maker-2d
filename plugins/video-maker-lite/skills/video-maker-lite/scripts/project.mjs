/**
 * Shared by render.mjs and stills.mjs: bundles the project for a sandbox that may only reach npm.
 * Google Fonts are replaced by the same fonts from the @fontsource packages, and the browser that is already
 * installed is used, so nothing is downloaded while rendering.
 */
import {existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {cpus} from 'node:os';
import {basename, join, resolve} from 'node:path';
import {bundle} from '@remotion/bundler';

const CACHE = resolve('node_modules/.cache/chat');
const SANDBOX_BROWSERS = '/opt/pw-browsers';
const BROWSER_NAMES = ['chrome-headless-shell', 'headless_shell', 'chrome', 'chromium'];

export function flag(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : fallback;
}

export function inputProps() {
  const file = flag('props');
  return file ? JSON.parse(readFileSync(file, 'utf8')) : {};
}

/** Every file below `dir`, sorted. */
export function filesIn(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, {withFileTypes: true, recursive: true})
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .sort();
}

/** "IBMPlexMono" → "ibm-plex-mono", the name of the @fontsource package. */
const packageName = (font) => font.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2').toLowerCase();

/** Module with the same loadFont() as @remotion/google-fonts/<font>, reading files from node_modules. */
function writeFontModule(font) {
  const name = packageName(font);
  const dir = resolve('node_modules/@fontsource', name);
  if (!existsSync(dir)) throw new Error(`Font "${font}" is not installed. Run: npm install @fontsource/${name}`);
  const {family} = JSON.parse(readFileSync(join(dir, 'metadata.json'), 'utf8'));
  const faces = readdirSync(join(dir, 'files')).flatMap((file) => {
    const match = file.match(/-latin-(\d+)-(normal|italic)\.woff2$/);
    return match ? [{weight: match[1], style: match[2], path: join(dir, 'files', file).replaceAll('\\', '/')}] : [];
  });
  const code = `import {cancelRender, continueRender, delayRender} from 'remotion';
${faces.map((face, i) => `import file${i} from ${JSON.stringify(face.path)};`).join('\n')}
const FACES = [${faces.map((face, i) => `{weight: '${face.weight}', style: '${face.style}', file: file${i}}`).join(', ')}];
const loading = new Map();
function load({weight, style, file}) {
  const key = style + weight;
  if (!loading.has(key)) {
    const handle = delayRender('Font ${family} ' + key);
    const face = new FontFace(${JSON.stringify(family)}, 'url(' + file + ')', {weight, style});
    loading.set(key, face.load().then(() => { document.fonts.add(face); continueRender(handle); }).catch(cancelRender));
  }
  return loading.get(key);
}
export const fontFamily = ${JSON.stringify(family)};
export function loadFont(style = 'normal', {weights} = {}) {
  const jobs = FACES.filter((face) => face.style === style && (!weights || weights.includes(face.weight))).map(load);
  if (!jobs.length) throw new Error('${family} has no ' + style + ' ' + (weights ?? []).join('/'));
  return {fontFamily, waitUntilDone: () => Promise.all(jobs)};
}
`;
  const file = join(CACHE, 'fonts', `${font}.js`);
  mkdirSync(join(CACHE, 'fonts'), {recursive: true});
  writeFileSync(file, code);
  return file;
}

function fontAliases() {
  const sources = filesIn('src').filter((file) => /\.tsx?$/.test(file)).map((file) => readFileSync(file, 'utf8'));
  const fonts = new Set(sources.flatMap((code) => [...code.matchAll(/['"]@remotion\/google-fonts\/(\w+)['"]/g)].map((match) => match[1])));
  return Object.fromEntries([...fonts].map((font) => [`@remotion/google-fonts/${font}$`, writeFontModule(font)]));
}

function sandboxBrowser() {
  if (!existsSync(SANDBOX_BROWSERS)) return undefined;
  const paths = readdirSync(SANDBOX_BROWSERS, {recursive: true}).map((path) => join(SANDBOX_BROWSERS, path));
  // statSync follows links: "chromium" may be a link to the program, or a folder.
  const isProgram = (path) => statSync(path, {throwIfNoEntry: false})?.isFile() ?? false;
  return BROWSER_NAMES.map((name) => paths.find((path) => basename(path) === name && isProgram(path))).find(Boolean);
}

/** Browser settings for @remotion/renderer. VIDEO_BROWSER overrides the lookup. */
export function browser() {
  const found = process.env.VIDEO_BROWSER ?? sandboxBrowser();
  if (!found) {
    process.stdout.write(`No browser in ${SANDBOX_BROWSERS}: Remotion will try to download one.\n`);
    return {};
  }
  return {browserExecutable: found, chromeMode: /headless/.test(basename(found)) ? 'headless-shell' : 'chrome-for-testing'};
}

/** The sandbox has few cores and does nothing else meanwhile: use them all, up to four tabs. */
export const concurrency = Number(flag('concurrency', String(Math.max(1, Math.min(4, cpus().length)))));

function isRunning(pid) {
  try {
    return process.kill(pid, 0);
  } catch {
    return false;
  }
}

/** A stopped command cannot delete its own bundle (about 45 MB), so the next one does. */
function removeOldBundles() {
  for (const name of readdirSync(CACHE)) {
    const pid = Number(name.match(/^bundle-(\d+)-/)?.[1]);
    if (pid && !isRunning(pid)) rmSync(join(CACHE, name), {recursive: true, force: true});
  }
}

/** Bundles src/index.ts, runs `use` with the serve URL, then deletes the bundle. */
export async function withProject(use) {
  const alias = fontAliases();
  mkdirSync(CACHE, {recursive: true});
  removeOldBundles();
  const outDir = mkdtempSync(join(CACHE, `bundle-${process.pid}-`));
  try {
    const serveUrl = await bundle({
      entryPoint: resolve('src/index.ts'),
      outDir,
      webpackOverride: (config) => ({...config, resolve: {...config.resolve, alias: {...config.resolve?.alias, ...alias}}}),
    });
    return await use(serveUrl);
  } finally {
    rmSync(outDir, {recursive: true, force: true});
  }
}

export function run(main) {
  main().catch((error) => {
    process.stderr.write(`Error: ${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
  });
}
