import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import {MUSIC_MODEL, musicRequestBody, parseMusicPresets} from '../src/lib/music';

describe('musicRequestBody', () => {
  it('defaults to the current model and instrumental output', () => {
    expect(musicRequestBody({prompt: ' warm acoustic ', seconds: 30})).toEqual({
      prompt: 'warm acoustic',
      model_id: MUSIC_MODEL,
      force_instrumental: true,
      music_length_ms: 30000,
    });
  });

  it('passes vocals and model overrides, never a seed (API rejects seed with prompt)', () => {
    const body = musicRequestBody({prompt: 'x', instrumental: false, model: 'music_v2'});
    expect(body).toEqual({prompt: 'x', model_id: 'music_v2', force_instrumental: false});
    expect(body).not.toHaveProperty('seed');
  });

  it('validates prompt and length', () => {
    expect(() => musicRequestBody({prompt: '  '})).toThrow(/empty/);
    expect(() => musicRequestBody({prompt: 'x', seconds: 2})).toThrow(/between 3 and 600/);
    expect(() => musicRequestBody({prompt: 'x', seconds: 601})).toThrow(/between 3 and 600/);
  });
});

describe('parseMusicPresets', () => {
  it('validates the repo presets', () => {
    const presets = parseMusicPresets(JSON.parse(readFileSync('src/audio/music-prompts.json', 'utf8')) as unknown);
    expect(presets.map((p) => p.id)).toContain('warm-acoustic');
    presets.forEach((p) => expect(p.prompt).toMatch(/no vocals/));
  });

  it('rejects malformed presets', () => {
    expect(() => parseMusicPresets([])).toThrow(/non-empty/);
    expect(() => parseMusicPresets([{id: 'a', prompt: 'x'}])).toThrow(/"use"/);
    expect(() => parseMusicPresets([{id: '../a', prompt: 'x', use: 'y'}])).toThrow(/invalid id/);
  });
});
