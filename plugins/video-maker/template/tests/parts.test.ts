import {describe, expect, it} from 'vitest';
import {assignTracks, frameSpan, toSeconds} from '../src/lib/parts';

describe('assignTracks', () => {
  it('puts non-overlapping parts of a lane on one track', () => {
    const tracks = assignTracks([
      {id: 'a', lane: 'sticker', from: 0, duration: 30},
      {id: 'b', lane: 'sticker', from: 30, duration: 30},
    ]);
    expect(tracks.map((t) => t.track)).toEqual(['sticker-1', 'sticker-1']);
  });

  it('opens a new track when parts overlap and reuses freed tracks', () => {
    const tracks = assignTracks([
      {id: 'a', lane: 'sticker', from: 0, duration: 60},
      {id: 'b', lane: 'sticker', from: 10, duration: 20},
      {id: 'c', lane: 'sticker', from: 35, duration: 10},
      {id: 'd', lane: 'sticker', from: 55, duration: 10},
    ]);
    expect(Object.fromEntries(tracks.map((t) => [t.id, t.track]))).toEqual({a: 'sticker-1', b: 'sticker-2', c: 'sticker-2', d: 'sticker-2'});
  });

  it('keeps lanes apart and the input order', () => {
    const tracks = assignTracks([
      {id: 's', lane: 'sfx', from: 0, duration: 10},
      {id: 'c', lane: 'caption', from: 0, duration: 10},
    ]);
    expect(tracks.map((t) => `${t.id}:${t.track}`)).toEqual(['s:sfx-1', 'c:caption-1']);
  });

  it('rejects duplicate ids', () => {
    expect(() =>
      assignTracks([
        {id: 'x', lane: 'a', from: 0, duration: 5},
        {id: 'x', lane: 'b', from: 0, duration: 5},
      ]),
    ).toThrow('duplicate');
  });

  it('rejects empty or negative spans', () => {
    expect(() => assignTracks([{id: 'x', lane: 'a', from: 0, duration: 0}])).toThrow('duration');
    expect(() => assignTracks([{id: 'x', lane: 'a', from: -1, duration: 5}])).toThrow('from');
  });
});

describe('frameSpan', () => {
  it('rounds both edges so back-to-back clips never overlap', () => {
    const a = frameSpan(98, 62, 30);
    const b = frameSpan(160, 41, 30);
    expect(a.start + a.duration).toBeCloseTo(b.start, 9);
    expect(a).toEqual({start: 3.267, duration: 2.066});
  });
});

describe('toSeconds', () => {
  it('converts frames to rounded seconds', () => {
    expect(toSeconds(45, 30)).toBe(1.5);
    expect(toSeconds(1, 30)).toBe(0.033);
  });
});
