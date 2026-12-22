/** One piece of footage or photo for a layout slot. `src` is a path inside public/; empty = placeholder. */
export type MediaItem = {
  src?: string;
  label: string;
  /** Seconds to skip at the start of a video. */
  trimStartSec?: number;
};
