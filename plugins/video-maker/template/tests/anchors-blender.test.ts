import {describe, expect, test} from 'vitest';
import {anchorAt} from '../src/lib/anchors';
import {blenderVersion, newestInstall, sliceFrames, stillFrames} from '../src/lib/blender';

const SHEET = {start: 10, points: {bar: [[1, 2], [3, 4], [5, 6]], empty: []}};

describe('3D anchors', () => {
  test('reads the position of the frame and holds the ends', () => {
    expect(anchorAt(SHEET, 'bar', 11)).toEqual({x: 3, y: 4});
    expect(anchorAt(SHEET, 'bar', 0)).toEqual({x: 1, y: 2});
    expect(anchorAt(SHEET, 'bar', 99)).toEqual({x: 5, y: 6});
  });

  test('names the known anchors when one is missing', () => {
    expect(() => anchorAt(SHEET, 'door', 0)).toThrow('No 3D anchor "door". Known: bar, empty');
    expect(() => anchorAt(SHEET, 'empty', 0)).toThrow('No 3D anchor "empty"');
  });
});

describe('blender helpers', () => {
  test('reads versions and picks the newest usable install', () => {
    expect(blenderVersion('Blender 5.0.0')).toBe(5);
    expect(blenderVersion('no version')).toBeUndefined();
    expect(newestInstall(['Blender 3.6', 'Blender 4.5', 'Blender 4.2', 'Tools'])).toBe('Blender 4.5');
    expect(newestInstall(['Blender 3.6'])).toBeUndefined();
  });

  test('splits frames without gaps or overlaps', () => {
    expect(sliceFrames(10, 3)).toEqual([{start: 0, end: 2}, {start: 3, end: 5}, {start: 6, end: 9}]);
    expect(sliceFrames(2, 5)).toEqual([{start: 0, end: 0}, {start: 1, end: 1}]);
    expect(sliceFrames(5, 0)).toEqual([{start: 0, end: 4}]);
    expect(sliceFrames(0, 3)).toEqual([]);
  });

  test('parses frames and seconds, rejects anything outside the film', () => {
    expect(stillFrames('30, 2.5s', 30, 100)).toEqual([30, 75]);
    expect(() => stillFrames('100', 30, 100)).toThrow('Bad frame "100"');
    expect(() => stillFrames('1,,2', 30, 100)).toThrow('Bad frame ""');
  });
});
