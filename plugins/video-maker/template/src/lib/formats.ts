export type VideoFormat = 'portrait' | 'landscape' | 'square';

const DIMENSIONS: Record<VideoFormat, {width: number; height: number}> = {
  portrait: {width: 1080, height: 1920},
  landscape: {width: 1920, height: 1080},
  square: {width: 1080, height: 1080},
};

export function dimensionsOf(format: VideoFormat): {width: number; height: number} {
  return DIMENSIONS[format];
}

export function isVideoFormat(value: string): value is VideoFormat {
  return value in DIMENSIONS;
}

/** Whole frames for a duration, never less than 1. */
export function framesFor(seconds: number, fps: number): number {
  return Math.max(1, Math.round(seconds * fps));
}
