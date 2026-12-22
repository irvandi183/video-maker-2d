import {describe, expect, it} from 'vitest';
import {
  clipKey,
  mean,
  orientationOf,
  parseMetadataValues,
  qualityScore,
  sampleTimes,
  segmentShots,
  shotFlags,
} from '../src/lib/footage';

describe('segmentShots', () => {
  it('splits at scene changes above the threshold', () => {
    const frames = [
      {t: 0, score: 0},
      {t: 2, score: 0.5},
      {t: 3, score: 0.1},
      {t: 5, score: 0.4},
    ];
    expect(segmentShots(frames, 8)).toEqual([
      {start: 0, end: 2},
      {start: 2, end: 5},
      {start: 5, end: 8},
    ]);
  });

  it('merges shots shorter than minShot into the neighbour', () => {
    const frames = [
      {t: 2, score: 0.9},
      {t: 2.3, score: 0.9},
    ];
    expect(segmentShots(frames, 6, 0.3, 0.6)).toEqual([
      {start: 0, end: 2},
      {start: 2, end: 6},
    ]);
  });

  it('carries a short first shot forward and merges a short last shot backwards', () => {
    expect(segmentShots([{t: 0.3, score: 0.9}], 5)).toEqual([{start: 0, end: 5}]);
    expect(segmentShots([{t: 4, score: 0.9}], 4.2)).toEqual([{start: 0, end: 4.2}]);
  });

  it('returns one shot when there are no cuts and nothing for empty clips', () => {
    expect(segmentShots([{t: 1, score: 0.1}], 4)).toEqual([{start: 0, end: 4}]);
    expect(segmentShots([], 0)).toEqual([]);
  });
});

describe('sampleTimes', () => {
  it('samples near start, middle and near end', () => {
    expect(sampleTimes({start: 2, end: 6})).toEqual([2.15, 4, 5.85]);
    expect(sampleTimes({start: 0, end: 0.4})).toEqual([0.1, 0.2, 0.3]);
  });
});

describe('quality heuristics', () => {
  it('flags exposure, softness and motion extremes', () => {
    expect(shotFlags({brightness: 30, detail: 2, motion: 0.001})).toEqual(['dark', 'soft', 'static']);
    expect(shotFlags({brightness: 230, detail: 10, motion: 0.1})).toEqual(['overexposed', 'fast-motion']);
    expect(shotFlags({brightness: 120, detail: 10, motion: 0.02})).toEqual([]);
  });

  it('scores well-exposed detailed shots above dark soft ones', () => {
    expect(qualityScore({brightness: 125, detail: 12, motion: 0.02})).toBe(1);
    expect(qualityScore({brightness: 20, detail: 2, motion: 0.2})).toBeLessThan(0.3);
  });
});

describe('orientationOf', () => {
  it('accounts for rotation metadata', () => {
    expect(orientationOf(1920, 1080)).toBe('landscape');
    expect(orientationOf(1080, 1920)).toBe('portrait');
    expect(orientationOf(1920, 1080, 90)).toBe('portrait');
    expect(orientationOf(1080, 1080)).toBe('square');
  });
});

describe('clipKey / parse helpers', () => {
  it('is stable and changes when the file changes', () => {
    expect(clipKey('D:/a.mp4', 10, 5)).toBe(clipKey('d:/A.mp4', 10, 5));
    expect(clipKey('D:/a.mp4', 10, 5)).not.toBe(clipKey('D:/a.mp4', 11, 5));
    expect(clipKey('x', 1, 1)).toMatch(/^[0-9a-f]{8}$/);
  });

  it('parses ffmpeg metadata output and averages', () => {
    const text = 'frame:0 pts:0 pts_time:0\nlavfi.scene_score=0.010\nframe:1 pts_time:0.04\nlavfi.scene_score=0.5';
    expect(parseMetadataValues(text, 'lavfi.scene_score')).toEqual([0.01, 0.5]);
    expect(parseMetadataValues(text, 'pts_time')).toEqual([0, 0.04]);
    expect(mean([1, 2, 3])).toBe(2);
    expect(mean([])).toBe(0);
  });
});
