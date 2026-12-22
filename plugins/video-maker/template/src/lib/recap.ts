import {DEFAULT_XF, type EditShot} from './edit-list.ts';
import {type PanelLayout, panelCount, panelRects} from './panels.ts';
import type {ToneFix} from './tone-fix.ts';

/**
 * Recap videos (event, year in review, product launch): photos and clips mixed in one list of scenes. A project
 * writes only its scene list (src/projects/<slug>/footage.ts); scripts/edit-prep.ts cuts the working copies
 * from it and src/templates/recap/Recap.tsx plays it.
 *
 * Imports carry the .ts extension because edit-prep loads this file in plain Node (type stripping).
 */
export type MediaKind = 'clip' | 'photo' | 'placeholder';
export type Orientation = 'portrait' | 'landscape';

export interface RecapMedia {
  /** Working-copy name; one id = one cut. A placeholder uses it as its label. */
  id: string;
  kind: MediaKind;
  /** Source relative to the project's SOURCE_DIR. */
  file?: string;
  /** Clip second the scene starts on. */
  src?: number;
  /** Playback speed (0.7 = slow motion). */
  rate?: number;
  /** Clip only: open up backlit faces without a colour look (src/lib/tone-fix.ts). */
  tone?: ToneFix;
  /** Clip only: vertical crop position, 0 top … 1 bottom. */
  focusY?: number;
  /** Photo only: CSS object-position, e.g. '50% 20%' to keep faces near the top edge. */
  position?: string;
}

/** A `type`, not an interface: scenes travel through Remotion props. */
export type RecapScene = EditShot & {layout: PanelLayout; media: readonly RecapMedia[]};

export interface Stage {
  width: number;
  height: number;
}

/** What scripts/edit-prep.ts needs to cut one working copy. */
export interface PrepShot {
  id: string;
  file: string;
  start: number;
  end: number;
  src: number;
  rate?: number;
  tone?: ToneFix;
  focusY?: number;
  /** Frames the clip keeps playing under the next scene's fade. */
  tail: number;
  look: 'none';
  size: string;
}

export interface PrepPhoto {
  id: string;
  file: string;
}

const MAX_PANELS = 3;

export const clip = (id: string, file: string, src: number, extra: Partial<RecapMedia> = {}): RecapMedia => ({...extra, id, kind: 'clip', file, src});
export const photo = (id: string, file: string, extra: Partial<RecapMedia> = {}): RecapMedia => ({...extra, id, kind: 'photo', file});
/** Labelled empty panel for a layout draft before the footage is chosen. */
export const draftPlaceholder = (label: string): RecapMedia => ({id: label, kind: 'placeholder'});

export function scene(id: string, start: number, end: number, layout: PanelLayout, media: readonly RecapMedia[], xf?: number): RecapScene {
  const needed = panelCount(layout);
  if (media.length !== needed) {
    throw new Error(`scene ${id}: layout ${layout} needs ${needed} picture(s), got ${media.length}`);
  }
  return {id, start, end, layout, media, ...(xf === undefined ? {} : {xf})};
}

const even = (n: number): number => 2 * Math.ceil(n / 2);

/** Clips of a scene list as edit-prep shots, each sized to the panel it fills. */
export function recapShots(scenes: readonly RecapScene[], stage: Stage): PrepShot[] {
  const shots = scenes.flatMap((s, i) => {
    const rects = panelRects(s.layout, stage.width, stage.height);
    const next = scenes[i + 1];
    const tail = next ? (next.xf ?? DEFAULT_XF) : 0;
    return s.media.flatMap((m, k): PrepShot[] => {
      if (m.kind !== 'clip') {
        return [];
      }
      if (!m.file) {
        throw new Error(`scene ${s.id}: clip ${m.id} has no source file`);
      }
      const {file, src = 0, rate, tone, focusY} = m;
      return [{id: m.id, file, start: s.start, end: s.end, src, rate, tone, focusY, tail, look: 'none', size: `${even(rects[k].w)}x${even(rects[k].h)}`}];
    });
  });
  const seen = new Set<string>();
  for (const {id} of shots) {
    if (seen.has(id)) {
      throw new Error(`recapShots: clip id ${id} is used twice; give the second cut its own id`);
    }
    seen.add(id);
  }
  return shots;
}

/** Photo files of a scene list, each once. */
export function recapPhotos(scenes: readonly RecapScene[]): PrepPhoto[] {
  const files = new Map<string, string>();
  for (const m of scenes.flatMap((s) => s.media)) {
    if (m.kind !== 'photo') {
      continue;
    }
    if (!m.file) {
      throw new Error(`recapPhotos: photo ${m.id} has no source file`);
    }
    const known = files.get(m.id);
    if (known !== undefined && known !== m.file) {
      throw new Error(`recapPhotos: photo id ${m.id} points at two files`);
    }
    files.set(m.id, m.file);
  }
  return [...files].map(([id, file]) => ({id, file}));
}

/** Where a project keeps its working copies under public/ (clips in the folder, photos in photos/). */
export function recapPaths(workDir: string): {workFile: (id: string) => string; photoFile: (id: string) => string} {
  return {workFile: (id) => `${workDir}/${id}.mp4`, photoFile: (id) => `${workDir}/photos/${id}.jpg`};
}

/** Length of the recap in seconds. */
export function recapEnd(scenes: readonly RecapScene[]): number {
  const last = scenes.at(-1);
  if (!last) {
    throw new Error('recapEnd: the scene list is empty');
  }
  return last.end;
}

/** Layout that crops a set of pictures the least: panels stand for portrait ones and lie for landscape ones. */
export function layoutFor(orientations: readonly Orientation[], stage: Stage): PanelLayout {
  const n = orientations.length;
  if (n < 1 || n > MAX_PANELS) {
    throw new Error(`layoutFor: 1–${MAX_PANELS} pictures per scene, got ${n}`);
  }
  const wide = stage.width >= stage.height;
  const portraits = orientations.filter((o) => o === 'portrait').length;
  if (n === 1) {
    return wide && portraits === 1 ? 'center' : 'fill';
  }
  if (n === MAX_PANELS && wide && portraits === 1) {
    return 'bento';
  }
  const standing = wide || portraits * 2 > n;
  if (n === 2) {
    return standing ? 'split2' : 'stack2';
  }
  return standing ? 'split3' : 'stack3';
}
