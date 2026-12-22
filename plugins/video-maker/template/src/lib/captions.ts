/**
 * Turn ElevenLabs word timings (words.json per scene) into Remotion `Caption`s on one timeline.
 * Runtime code is self-contained (type-only imports are erased) so Node scripts can use it directly.
 */
import type {Caption} from '@remotion/captions';
import type {WordTiming} from './narration';

export interface SceneWords {
  id: string;
  /** Audio length of the scene in seconds (from the narration manifest). */
  duration: number;
  words: WordTiming[];
}

/** Start time (s) of each scene when scenes are placed back to back with an optional gap. */
export function sceneOffsets(scenes: readonly SceneWords[], gapSeconds = 0): number[] {
  return scenes.reduce<number[]>((acc, _scene, i) => {
    if (i === 0) {
      return [0];
    }
    const prev = scenes[i - 1];
    return [...acc, acc[i - 1] + prev.duration + gapSeconds];
  }, []);
}

/**
 * One Caption per spoken word. Every word except the very first carries a leading space, which is
 * the token format `createTikTokStyleCaptions` expects for joining words into pages.
 */
export function buildCaptions(scenes: readonly SceneWords[], gapSeconds = 0, offsets?: readonly number[]): Caption[] {
  const starts = offsets ?? sceneOffsets(scenes, gapSeconds);
  if (starts.length !== scenes.length) {
    throw new Error(`Expected ${scenes.length} scene offsets, got ${starts.length}`);
  }
  const ms = (s: number): number => Math.round(s * 1000);
  return scenes
    .flatMap((scene, i) => scene.words.map((w) => ({word: w, offset: starts[i]})))
    .map(({word, offset}, index) => ({
      text: index === 0 ? word.word : ` ${word.word}`,
      startMs: ms(offset + word.start),
      endMs: ms(offset + word.end),
      timestampMs: ms(offset + (word.start + word.end) / 2),
      confidence: 1,
    }));
}

/** Last spoken millisecond, or 0 when there are no captions. */
export function captionsEndMs(captions: readonly Caption[]): number {
  return captions.reduce((max, c) => Math.max(max, c.endMs), 0);
}
