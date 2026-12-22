import {describe, expect, it} from 'vitest';
import {filterChain, gradeFor, isLook, meanStats, parseSignalstats} from '../src/lib/color-grade';

const NEUTRAL = {yavg: 118, ymin: 16, ymax: 235, uavg: 128, vavg: 128, satavg: 40};

describe('gradeFor', () => {
  it('leaves well-exposed neutral footage almost untouched', () => {
    const p = gradeFor(NEUTRAL, 'natural');
    expect(p.gamma).toBeCloseTo(1, 2);
    expect(p.red).toBe(0);
    expect(p.blue).toBe(0);
    expect(p.denoise).toBe(0);
  });

  it('lifts dark footage, flattens casts and denoises at night', () => {
    const p = gradeFor({yavg: 60, ymin: 10, ymax: 200, uavg: 140, vavg: 120, satavg: 15}, 'night');
    expect(p.gamma).toBeGreaterThan(1.2);
    expect(p.blue).toBeLessThan(0);
    expect(p.red).toBeGreaterThan(0);
    expect(p.saturation).toBeCloseTo(1.2);
    expect(p.lift).toBe(0.07);
    expect(p.denoise).toBe(4.5);
  });

  it('clamps extreme values', () => {
    const p = gradeFor({yavg: 2, ymin: 0, ymax: 10, uavg: 255, vavg: 0, satavg: 0}, 'warm');
    expect(p.gamma).toBe(1.6);
    expect(p.contrast).toBe(1.18);
    expect(p.blue).toBe(-0.3);
    expect(p.red).toBe(0.3);
  });
});

describe('filterChain', () => {
  it('builds the ffmpeg chain in order and skips disabled steps', () => {
    expect(filterChain({gamma: 1, contrast: 1, saturation: 1, red: 0, blue: 0, lift: 0, denoise: 0, sharpen: 0})).toBe('eq=gamma=1:contrast=1:saturation=1');
    const full = filterChain({gamma: 1.2, contrast: 1.05, saturation: 1.1, red: 0.05, blue: -0.02, lift: 0.07, denoise: 2, sharpen: 0.3});
    expect(full.split(',').map((s) => s.split('=')[0])).toEqual(['hqdn3d', 'eq', 'curves', 'colorbalance', 'unsharp']);
    expect(full).toContain("curves=master='0/0 0.25/0.32 0.6/0.635 1/1'");
  });
});

describe('meanStats / parseSignalstats / isLook', () => {
  it('averages frames and rejects an empty list', () => {
    expect(meanStats([NEUTRAL, {...NEUTRAL, yavg: 100}]).yavg).toBe(109);
    expect(() => meanStats([])).toThrow('No frame stats');
  });

  it('parses metadata=print output and drops incomplete frames', () => {
    const text = [
      'frame:0    pts:0       pts_time:0',
      'lavfi.signalstats.YMIN=16', 'lavfi.signalstats.YAVG=90.5', 'lavfi.signalstats.YMAX=230',
      'lavfi.signalstats.UAVG=127', 'lavfi.signalstats.VAVG=131', 'lavfi.signalstats.SATAVG=33.2',
      'frame:1    pts:1       pts_time:1',
      'lavfi.signalstats.YAVG=91',
    ].join('\n');
    expect(parseSignalstats(text)).toEqual([{ymin: 16, yavg: 90.5, ymax: 230, uavg: 127, vavg: 131, satavg: 33.2}]);
  });

  it('recognises looks', () => {
    expect(isLook('night')).toBe(true);
    expect(isLook('sepia')).toBe(false);
  });
});
