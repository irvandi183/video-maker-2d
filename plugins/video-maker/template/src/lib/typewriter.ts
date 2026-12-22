/**
 * Characters visible at `frame` for a typewriter reveal.
 * The first character appears exactly at `delay`, then one more every `framesPerChar` frames.
 */
export function typedText(text: string, frame: number, framesPerChar: number, delay = 0): string {
  if (frame < delay) {
    return '';
  }
  if (framesPerChar <= 0) {
    return text;
  }
  const count = Math.floor((frame - delay) / framesPerChar) + 1;
  return text.slice(0, Math.min(text.length, count));
}

/** Frames needed to finish typing `text`. */
export function typingDuration(text: string, framesPerChar: number): number {
  if (framesPerChar <= 0 || text.length === 0) {
    return 0;
  }
  return Math.ceil((text.length - 1) * framesPerChar) + 1;
}
