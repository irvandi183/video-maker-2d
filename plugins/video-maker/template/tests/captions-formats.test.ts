import {describe, expect, it} from 'vitest';
import {buildCaptions, captionsEndMs, sceneOffsets} from '../src/lib/captions';
import {dimensionsOf, framesFor, isVideoFormat} from '../src/lib/formats';

const SCENES = [
  {id: 's01', duration: 2, words: [{word: 'Kedai', start: 0.1, end: 0.5}, {word: 'baru', start: 0.6, end: 1.0}]},
  {id: 's02', duration: 1.5, words: [{word: 'Dekat', start: 0.2, end: 0.6}]},
];

describe('sceneOffsets', () => {
  it('places scenes back to back with an optional gap', () => {
    expect(sceneOffsets(SCENES)).toEqual([0, 2]);
    expect(sceneOffsets(SCENES, 0.5)).toEqual([0, 2.5]);
    expect(sceneOffsets([])).toEqual([]);
  });
});

describe('buildCaptions', () => {
  it('creates one caption per word on the shared timeline', () => {
    expect(buildCaptions(SCENES)).toEqual([
      {text: 'Kedai', startMs: 100, endMs: 500, timestampMs: 300, confidence: 1},
      {text: ' baru', startMs: 600, endMs: 1000, timestampMs: 800, confidence: 1},
      {text: ' Dekat', startMs: 2200, endMs: 2600, timestampMs: 2400, confidence: 1},
    ]);
  });

  it('accepts explicit scene offsets (scenes placed by the edit) and validates their count', () => {
    expect(buildCaptions(SCENES, 0, [0, 5])[2].startMs).toBe(5200);
    expect(() => buildCaptions(SCENES, 0, [0])).toThrow(/Expected 2 scene offsets/);
  });

  it('reports the last spoken millisecond', () => {
    expect(captionsEndMs(buildCaptions(SCENES))).toBe(2600);
    expect(captionsEndMs([])).toBe(0);
  });
});

describe('formats', () => {
  it('maps formats to standard social dimensions', () => {
    expect(dimensionsOf('portrait')).toEqual({width: 1080, height: 1920});
    expect(dimensionsOf('landscape')).toEqual({width: 1920, height: 1080});
    expect(dimensionsOf('square')).toEqual({width: 1080, height: 1080});
    expect(isVideoFormat('portrait')).toBe(true);
    expect(isVideoFormat('vertical')).toBe(false);
  });

  it('never returns zero frames', () => {
    expect(framesFor(4, 30)).toBe(120);
    expect(framesFor(0, 30)).toBe(1);
  });
});
