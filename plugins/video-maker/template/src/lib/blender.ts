/** Pure helpers for scripts/blender.ts: which Blender to use and how to split a render. */

export const MIN_BLENDER = 4.2;

/** "Blender 5.0.0" or "Blender 4.5 LTS" → 5 / 4.5; undefined when there is no version in the text. */
export function blenderVersion(text: string): number | undefined {
  const match = text.match(/(\d+)\.(\d+)/);
  return match ? Number(`${match[1]}.${match[2]}`) : undefined;
}

/** Newest install among folder names such as "Blender 4.2"; versions below {@link MIN_BLENDER} are ignored. */
export function newestInstall(folders: readonly string[]): string | undefined {
  return folders
    .map((name) => ({name, version: blenderVersion(name) ?? 0}))
    .filter((f) => f.version >= MIN_BLENDER)
    .sort((a, b) => b.version - a.version)[0]?.name;
}

export interface Slice {
  start: number;
  /** Last frame, inclusive. */
  end: number;
}

/** Split `total` frames into up to `parts` contiguous ranges that Blender can render side by side. */
export function sliceFrames(total: number, parts: number): Slice[] {
  if (total <= 0) {
    return [];
  }
  const count = Math.max(1, Math.min(Math.floor(parts), total));
  return Array.from({length: count}, (_, i) => ({
    start: Math.floor((total * i) / count),
    end: Math.floor((total * (i + 1)) / count) - 1,
  }));
}

/** "30, 2.5s" → frame numbers, checked against the length of the film. */
export function stillFrames(list: string, fps: number, total: number): number[] {
  return list.split(',').map((raw) => {
    const s = raw.trim();
    const frame = s.endsWith('s') ? Math.round(Number(s.slice(0, -1)) * fps) : Number(s);
    if (s === '' || !Number.isInteger(frame) || frame < 0 || frame >= total) {
      throw new Error(`Bad frame "${raw}" (film has ${total} frames)`);
    }
    return frame;
  });
}
