#!/usr/bin/env node
/**
 * Finalize a draft written by VectCutAPI's save_draft so CapCut treats it as a unique,
 * self-contained project.
 *
 *   npm run capcut:finalize -- --project cc_<name> [--drafts-dir <path>]
 *
 * - refuses any folder not prefixed `cc_` (never touches the user's own projects)
 * - fresh draft_id / content id (the template ships one fixed id for every draft)
 * - real draft_name / draft_fold_path / draft_root_path
 * - relinks video/audio materials to the copies inside <project>/assets
 * - mirrors draft_info.json → draft_content.json (newer CapCut builds read draft_content.json)
 */
import {randomUUID} from 'node:crypto';
import {existsSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {finalizeMeta, isManagedProjectName, relinkMaterials} from '../src/lib/capcut-draft.ts';

const ASSET_TYPES = ['video', 'audio', 'image'] as const;

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function defaultDraftsDir(): string {
  const base = process.env.LOCALAPPDATA;
  if (!base) {
    throw new Error('LOCALAPPDATA not set; pass --drafts-dir');
  }
  return join(base, 'CapCut', 'User Data', 'Projects', 'com.lveditor.draft');
}

function assetIndex(projectDir: string): Record<string, string> {
  const entries = ASSET_TYPES.flatMap((type) => {
    const dir = join(projectDir, 'assets', type);
    return existsSync(dir) ? readdirSync(dir).map((file): [string, string] => [file, join(dir, file)]) : [];
  });
  return Object.fromEntries(entries);
}

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8')) as unknown;
}

function main(): void {
  const project = arg('project');
  if (!project || !isManagedProjectName(project)) {
    throw new Error('--project must be a draft folder name starting with "cc_" (letters, numbers, - and _ only)');
  }
  const draftsDir = arg('drafts-dir') ?? defaultDraftsDir();
  const projectDir = join(draftsDir, project);
  const infoPath = join(projectDir, 'draft_info.json');
  const metaPath = join(projectDir, 'draft_meta_info.json');
  if (!existsSync(infoPath) || !existsSync(metaPath)) {
    throw new Error(`Not a VectCutAPI draft (draft_info.json / draft_meta_info.json missing): ${projectDir}`);
  }

  const contentId = randomUUID().toUpperCase();
  const {content, relinked, missing} = relinkMaterials(readJson(infoPath), assetIndex(projectDir), contentId);
  const serialized = JSON.stringify(content);
  writeFileSync(infoPath, serialized);
  writeFileSync(join(projectDir, 'draft_content.json'), serialized);

  const meta = finalizeMeta(readJson(metaPath), {
    name: project,
    folder: projectDir,
    root: draftsDir,
    draftId: randomUUID().toUpperCase(),
    nowMicros: Date.now() * 1000,
  });
  writeFileSync(metaPath, JSON.stringify(meta));

  process.stdout.write(`Finalized ${projectDir}\n  relinked materials: ${relinked}\n`);
  if (missing.length > 0) {
    process.stdout.write(`  WARNING: not found in assets (left as is):\n${missing.map((m) => `    ${m}`).join('\n')}\n`);
  }
}

try {
  main();
} catch (error: unknown) {
  process.stderr.write(`Error: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
