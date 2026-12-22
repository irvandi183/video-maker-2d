import {describe, expect, test} from 'vitest';
import {DEFAULT_XF, HANDLE_SEC, fadeOpacity, placeShots, trimRange, trimStart, type EditShot} from '../src/lib/edit-list';

const shots: EditShot[] = [
  {id: 'a', start: 10, end: 12, src: 1},
  {id: 'b', start: 12, end: 15, src: 0.2, xf: 12},
  {id: 'c', start: 15, end: 16},
];

describe('placeShots', () => {
  test('starts each shot on its cut and extends the previous one by the incoming fade', () => {
    const [a, b, c] = placeShots(shots, 10, 30);
    expect(a).toMatchObject({from: 0, durationInFrames: 60 + 12, fadeIn: 0});
    expect(b).toMatchObject({from: 60, durationInFrames: 90 + DEFAULT_XF, fadeIn: 12});
    expect(c).toMatchObject({from: 150, durationInFrames: 30, fadeIn: DEFAULT_XF});
  });

  test('reports the in-point inside the trimmed working copy', () => {
    const [a, b, c] = placeShots(shots, 10, 30);
    expect(a.trimIn).toBeCloseTo(HANDLE_SEC);
    expect(b.trimIn).toBeCloseTo(0.2);
    expect(c.trimIn).toBe(0);
  });

  test('keeps the playback rate', () => {
    expect(placeShots([{id: 'x', start: 0, end: 1, src: 0, rate: 0.7}], 0, 30)[0].rate).toBe(0.7);
  });

  test('throws on a gap between shots', () => {
    expect(() => placeShots([{id: 'a', start: 0, end: 1}, {id: 'b', start: 1.5, end: 2}], 0, 30)).toThrow(/gap/);
  });

  test('throws on a shot that ends before it starts', () => {
    expect(() => placeShots([{id: 'a', start: 2, end: 1}], 0, 30)).toThrow(/ends before/);
  });

  test('throws on a non-positive rate', () => {
    expect(() => placeShots([{id: 'a', start: 0, end: 1, rate: 0}], 0, 30)).toThrow(/rate/);
  });
});

describe('trimRange', () => {
  test('covers the handle, the shot, the outgoing fade and a tail handle', () => {
    const r = trimRange({id: 'a', start: 10, end: 12, src: 3, rate: 0.5}, 15, 30);
    expect(r.from).toBeCloseTo(3 - HANDLE_SEC);
    expect(r.to).toBeCloseTo(3 + (2 + 0.5) * 0.5 + HANDLE_SEC);
  });

  test('throws for a shot without a source', () => {
    expect(() => trimRange({id: 'board', start: 0, end: 1}, 0, 30)).toThrow(/no source/);
  });

  test('never starts before 0', () => {
    expect(trimStart(0.2)).toBe(0);
  });
});

describe('fadeOpacity', () => {
  test('ramps 0 → 1 over the fade and is 1 without one', () => {
    expect(fadeOpacity(0, 10)).toBe(0);
    expect(fadeOpacity(5, 10)).toBe(0.5);
    expect(fadeOpacity(20, 10)).toBe(1);
    expect(fadeOpacity(0, 0)).toBe(1);
  });
});
