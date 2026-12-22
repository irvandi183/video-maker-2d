import {describe, expect, test} from 'vitest';
import {LIFT_GAMMA, shadowLiftFilter, toneFixFilter} from '../src/lib/tone-fix';

describe('toneFixFilter', () => {
  test('neutral fix returns an empty fragment', () => {
    expect(toneFixFilter({}, 1080, 1920)).toBe('');
    expect(toneFixFilter({black: 16, sat: 1}, 1080, 1920)).toBe('');
  });

  test('black point maps the raised black to 16 and keeps white at 235', () => {
    const f = toneFixFilter({black: 26}, 1080, 1920);
    expect(f).toBe("lutyuv=y='clip(16+(val-26)*1.0478,16,255)',format=yuv420p");
    // 235 stays 235: 16 + (235 - 26) * 219 / 209
    expect(16 + (235 - 26) * (219 / 209)).toBeCloseTo(235, 6);
  });

  test('sat scales both chroma planes around neutral', () => {
    const f = toneFixFilter({sat: 1.15}, 1080, 1920);
    expect(f).toContain("u='clip(128+(val-128)*1.150,16,240)'");
    expect(f).toContain("v='clip(128+(val-128)*1.150,16,240)'");
    expect(f).not.toContain('y=');
  });

  test('levels run before the masked lift', () => {
    const f = toneFixFilter({black: 30, lift: {strength: 0.8}}, 1080, 1920);
    expect(f.indexOf('lutyuv=y=')).toBeLessThan(f.indexOf('split=3'));
    expect(f.endsWith('maskedmerge,format=yuv420p')).toBe(true);
  });

  test('rejects out-of-range levels', () => {
    expect(() => toneFixFilter({black: 10}, 1080, 1920)).toThrow('black');
    expect(() => toneFixFilter({sat: 2}, 1080, 1920)).toThrow('sat');
  });
});

describe('shadowLiftFilter', () => {
  test('blends a luma-lifted copy through a blurred mask whose chroma planes are zero', () => {
    const f = shadowLiftFilter({strength: 0.8}, 1080, 1920);
    expect(f.startsWith('format=yuv444p,split=3')).toBe(true);
    expect(f).toContain(`lutyuv=y='255*pow(val/255,${LIFT_GAMMA})'`);
    expect(f).toContain('scale=135:240');
    expect(f).toContain("lutyuv=y='255*0.800*clip((150-val)/105,0,1)':u=0:v=0[tf_k]");
  });

  test('custom ramp and gamma', () => {
    const f = shadowLiftFilter({strength: 1, from: 120, full: 20, gamma: 0.45}, 1080, 1920);
    expect(f).toContain('clip((120-val)/100,0,1)');
    expect(f).toContain('pow(val/255,0.45)');
  });

  test('rejects out-of-range values', () => {
    expect(() => shadowLiftFilter({strength: 0}, 1080, 1920)).toThrow('strength');
    expect(() => shadowLiftFilter({strength: 1.2}, 1080, 1920)).toThrow('strength');
    expect(() => shadowLiftFilter({strength: 0.5, from: 40, full: 60}, 1080, 1920)).toThrow('full');
    expect(() => shadowLiftFilter({strength: 1, gamma: 0.1}, 1080, 1920)).toThrow('gamma');
  });
});
