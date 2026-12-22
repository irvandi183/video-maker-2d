import {describe, expect, test} from 'vitest';
import {clip, draftPlaceholder, layoutFor, photo, recapEnd, recapPaths, recapPhotos, recapShots, type RecapScene, scene} from '../src/lib/recap';

const WIDE = {width: 1920, height: 1080};
const TALL = {width: 1080, height: 1920};

const SCENES: RecapScene[] = [
  scene('a', 0, 3, 'fill', [clip('open', 'video/open.mp4', 2)]),
  scene('b', 3, 5.5, 'split2', [clip('left', 'video/left.mov', 1, {rate: 0.8, focusY: 0.3}), photo('p01', 'foto/p01.jpg')], 12),
  scene('c', 5.5, 8, 'fill', [photo('p02', 'foto/p02.jpg')]),
];

describe('scene', () => {
  test('rejects a picture count that does not fill the layout', () => {
    expect(() => scene('x', 0, 1, 'split3', [photo('p1', 'a.jpg'), photo('p2', 'b.jpg')])).toThrow(/split3.*3.*2/);
  });

  test('keeps the default cross-fade unless one is given', () => {
    expect(SCENES[0]).not.toHaveProperty('xf');
    expect(SCENES[1].xf).toBe(12);
  });
});

describe('recapShots', () => {
  test('lists only clips, sized to the panel they fill', () => {
    const shots = recapShots(SCENES, WIDE);
    expect(shots.map((s) => [s.id, s.size])).toEqual([
      ['open', '1920x1080'],
      ['left', '960x1080'],
    ]);
  });

  test('sizes follow the stage, so the same scene works in 9:16', () => {
    expect(recapShots(SCENES, TALL).map((s) => s.size)).toEqual(['1080x1920', '540x1920']);
  });

  test('carries the fade of the next scene, not of the neighbouring panel', () => {
    const [open, left] = recapShots(SCENES, WIDE);
    expect(open.tail).toBe(12);
    expect(left.tail).toBe(6);
  });

  test('the last scene needs no outgoing fade', () => {
    expect(recapShots([SCENES[0]], WIDE)[0].tail).toBe(0);
  });

  test('keeps timing, crop and speed, and defaults to the camera colour', () => {
    expect(recapShots(SCENES, WIDE)[1]).toMatchObject({start: 3, end: 5.5, src: 1, rate: 0.8, focusY: 0.3, look: 'none'});
  });

  test('rejects one id used for two different cuts (the working copies would overwrite each other)', () => {
    const twice = [SCENES[0], scene('b', 3, 5, 'fill', [clip('open', 'video/open.mp4', 9)])];
    expect(() => recapShots(twice, WIDE)).toThrow(/open/);
  });

  test('rounds odd panel sizes to even numbers for H.264', () => {
    const odd = [scene('a', 0, 1, 'stack3', [clip('x', 'x.mp4', 0), clip('y', 'y.mp4', 0), clip('z', 'z.mp4', 0)])];
    for (const s of recapShots(odd, {width: 1080, height: 1350 + 1})) {
      s.size.split('x').forEach((n) => expect(Number(n) % 2).toBe(0));
    }
  });
});

describe('recapPhotos', () => {
  test('lists every photo file once', () => {
    const again = [...SCENES, scene('d', 8, 9, 'fill', [photo('p02', 'foto/p02.jpg')])];
    expect(recapPhotos(again)).toEqual([
      {id: 'p01', file: 'foto/p01.jpg'},
      {id: 'p02', file: 'foto/p02.jpg'},
    ]);
  });

  test('rejects one id pointing at two files', () => {
    expect(() => recapPhotos([scene('a', 0, 1, 'split2', [photo('p', 'a.jpg'), photo('p', 'b.jpg')])])).toThrow(/p/);
  });
});

describe('recapPaths', () => {
  test('keeps clips and photos apart, so a photo and a clip may share an id', () => {
    const {workFile, photoFile} = recapPaths('footage/gathering');
    expect(workFile('a1')).toBe('footage/gathering/a1.mp4');
    expect(photoFile('a1')).toBe('footage/gathering/photos/a1.jpg');
  });
});

describe('recapEnd', () => {
  test('is the end of the last scene', () => {
    expect(recapEnd(SCENES)).toBe(8);
  });

  test('throws without scenes', () => {
    expect(() => recapEnd([])).toThrow(/scene/);
  });
});

describe('layoutFor', () => {
  test('portrait pictures stand side by side, landscape ones are stacked on a tall stage', () => {
    expect(layoutFor(['portrait', 'portrait'], TALL)).toBe('split2');
    expect(layoutFor(['landscape', 'landscape', 'landscape'], TALL)).toBe('stack3');
  });

  test('a wide stage puts one portrait next to two landscape pictures in a bento', () => {
    expect(layoutFor(['portrait', 'landscape', 'landscape'], WIDE)).toBe('bento');
    expect(layoutFor(['portrait', 'portrait', 'portrait'], WIDE)).toBe('split3');
  });

  test('a single picture against the stage is centred, along it fills', () => {
    expect(layoutFor(['portrait'], WIDE)).toBe('center');
    expect(layoutFor(['landscape'], WIDE)).toBe('fill');
    expect(layoutFor(['portrait'], TALL)).toBe('fill');
  });

  test('rejects more than three pictures', () => {
    expect(() => layoutFor(['portrait', 'portrait', 'portrait', 'portrait'], WIDE)).toThrow(/3/);
  });
});

describe('draftPlaceholder', () => {
  test('needs no file, so a layout can be shown before footage is picked', () => {
    const s = scene('a', 0, 1, 'fill', [draftPlaceholder('Foto grup')]);
    expect(recapShots([s], WIDE)).toEqual([]);
    expect(recapPhotos([s])).toEqual([]);
  });
});
