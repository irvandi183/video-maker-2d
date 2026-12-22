/**
 * ffmpeg filter chains for finishing audio stems before they go to CapCut.
 * Self-contained (no imports) for Node type stripping.
 */

export type AudioPreset = 'vo' | 'music' | 'sfx';

export interface MasterOptions {
  /** Integrated loudness target in LUFS (overrides the preset). */
  lufs?: number;
  /** Add a very short, quiet room reflection so a dry TTS voice sounds less "in a void". */
  room?: boolean;
}

const PRESET_LUFS: Record<AudioPreset, number> = {
  // Standalone/social VO sits around -16 LUFS; music beds are kept far lower so VO stays on top.
  vo: -16,
  music: -26,
  sfx: -20,
};

const VO_CHAIN = [
  'highpass=f=80',
  'deesser=i=0.4',
  'equalizer=f=250:t=q:w=1:g=-1.5',
  'equalizer=f=3500:t=q:w=1:g=1.5',
  'acompressor=threshold=-20dB:ratio=2.5:attack=15:release=200:makeup=2',
];

const ROOM = 'aecho=0.85:0.6:18|31:0.08|0.05';

export function isAudioPreset(value: string): value is AudioPreset {
  return value === 'vo' || value === 'music' || value === 'sfx';
}

/** Filter graph for `ffmpeg -af`. Ends with loudness normalization and a true-peak ceiling. */
export function masterFilter(preset: AudioPreset, options: MasterOptions = {}): string {
  const lufs = options.lufs ?? PRESET_LUFS[preset];
  if (!Number.isFinite(lufs) || lufs > -5 || lufs < -40) {
    throw new Error(`Loudness target must be between -40 and -5 LUFS (got ${lufs})`);
  }
  const shaping = preset === 'vo' ? [...VO_CHAIN, ...(options.room ? [ROOM] : [])] : preset === 'music' ? ['highpass=f=30'] : [];
  return [...shaping, `loudnorm=I=${lufs}:TP=-1.5:LRA=11`].join(',');
}
