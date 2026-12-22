/**
 * Pure helpers to finalize CapCut drafts written by VectCutAPI. Self-contained (no imports) so
 * scripts/capcut-finalize.ts can run with Node type stripping.
 */

/** Drafts we create are prefixed `cc_`; tooling refuses to touch anything else (user's own projects). */
const MANAGED_NAME = /^cc_[A-Za-z0-9_-]+$/;

export function isManagedProjectName(name: string): boolean {
  return MANAGED_NAME.test(name);
}

/** CapCut on Windows stores paths with forward slashes. */
export function toCapcutPath(path: string): string {
  return path.replace(/\\/g, '/');
}

export function baseName(path: string): string {
  return path.split(/[\\/]/).pop() ?? path;
}

type Json = Record<string, unknown>;

function isRecord(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export interface RelinkResult {
  content: Json;
  relinked: number;
  missing: string[];
}

/**
 * Point every video/audio material at the copy inside the project folder.
 * `assetIndex` maps file basename → absolute path inside <project>/assets.
 */
export function relinkMaterials(content: unknown, assetIndex: Readonly<Record<string, string>>, newId: string): RelinkResult {
  if (!isRecord(content) || !isRecord(content.materials)) {
    throw new Error('Draft content has no "materials" object');
  }
  const materials = content.materials;
  const missing: string[] = [];
  let relinked = 0;
  const relinkList = (list: unknown): unknown =>
    Array.isArray(list)
      ? list.map((item: unknown) => {
          if (!isRecord(item) || typeof item.path !== 'string' || item.path === '') {
            return item;
          }
          const target = assetIndex[baseName(item.path)];
          if (!target) {
            missing.push(item.path);
            return item;
          }
          relinked += 1;
          return {...item, path: toCapcutPath(target)};
        })
      : list;
  const nextMaterials = {...materials, videos: relinkList(materials.videos), audios: relinkList(materials.audios)};
  return {content: {...content, id: newId, materials: nextMaterials}, relinked, missing};
}

export interface MetaFields {
  name: string;
  folder: string;
  root: string;
  draftId: string;
  nowMicros: number;
}

/** Fresh identity + real location for draft_meta_info.json (the template ships fixed values). */
export function finalizeMeta(meta: unknown, fields: MetaFields): Json {
  if (!isRecord(meta)) {
    throw new Error('draft_meta_info.json is not an object');
  }
  return {
    ...meta,
    draft_name: fields.name,
    draft_fold_path: toCapcutPath(fields.folder),
    draft_root_path: toCapcutPath(fields.root),
    draft_id: fields.draftId,
    tm_draft_create: fields.nowMicros,
    tm_draft_modified: fields.nowMicros,
  };
}
