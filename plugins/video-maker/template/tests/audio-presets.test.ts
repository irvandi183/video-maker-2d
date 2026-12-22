import {describe, expect, it} from 'vitest';
import {isAudioPreset, masterFilter} from '../src/lib/audio-presets';

describe('masterFilter', () => {
  it('builds the VO chain ending in loudness normalization', () => {
    const chain = masterFilter('vo');
    expect(chain.startsWith('highpass=f=80')).toBe(true);
    expect(chain).toContain('deesser');
    expect(chain).toContain('acompressor');
    expect(chain.endsWith('loudnorm=I=-16:TP=-1.5:LRA=11')).toBe(true);
    expect(chain).not.toContain('aecho');
  });

  it('adds a subtle room only when asked', () => {
    expect(masterFilter('vo', {room: true})).toContain('aecho');
    expect(masterFilter('music', {room: true})).not.toContain('aecho');
  });

  it('keeps music beds low and allows overriding the target', () => {
    expect(masterFilter('music')).toBe('highpass=f=30,loudnorm=I=-26:TP=-1.5:LRA=11');
    expect(masterFilter('sfx', {lufs: -18})).toBe('loudnorm=I=-18:TP=-1.5:LRA=11');
  });

  it('rejects unreasonable loudness targets', () => {
    expect(() => masterFilter('vo', {lufs: 0})).toThrow(/between -40 and -5/);
    expect(() => masterFilter('vo', {lufs: Number.NaN})).toThrow();
  });
});

describe('isAudioPreset', () => {
  it('accepts known presets only', () => {
    expect(isAudioPreset('vo')).toBe(true);
    expect(isAudioPreset('master')).toBe(false);
  });
});
