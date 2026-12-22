import {describe, expect, it} from 'vitest';
import {
  checkAudio,
  checkFormat,
  checkMask,
  checkMusicGap,
  checkNarration,
  checkPace,
  checkStructure,
  checkTexts,
  checkVisual,
  DEFAULT_QC,
  holdNeeded,
  medianGap,
  paceWpm,
  parseIntervals,
  parseLoudness,
  sceneGaps,
  summarize,
  tempoForPace,
  wordErrorRate,
  type VideoInfo,
} from '../src/lib/qc';

const INFO: VideoInfo = {width: 1080, height: 1920, fps: 30, duration: 25, videoCodec: 'h264', pixFmt: 'yuv420p', hasAudio: true};

describe('parsers', () => {
  it('reads the ebur128 summary', () => {
    const log = 'Summary:\n\n  Integrated loudness:\n    I:         -16.4 LUFS\n  Loudness range:\n    LRA:         4.1 LU\n  True peak:\n    Peak:       -1.8 dBFS';
    expect(parseLoudness(log)).toEqual({integrated: -16.4, lra: 4.1, truePeak: -1.8});
  });

  it('reads black, freeze and silence intervals', () => {
    const log = [
      '[blackdetect @ 0x1] black_start:0 black_end:0.4 black_duration:0.4',
      '[freezedetect @ 0x2] lavfi.freezedetect.freeze_start: 3.2',
      '[freezedetect @ 0x2] lavfi.freezedetect.freeze_duration: 2.1',
      '[freezedetect @ 0x2] lavfi.freezedetect.freeze_end: 5.3',
      '[silencedetect @ 0x3] silence_start: 0',
      '[silencedetect @ 0x3] silence_end: 0.8 | silence_duration: 0.8',
      '[silencedetect @ 0x3] silence_start: 24.1',
    ].join('\n');
    expect(parseIntervals(log, 'black', 25)).toEqual([{start: 0, end: 0.4}]);
    expect(parseIntervals(log, 'freeze', 25)).toEqual([{start: 3.2, end: 5.3}]);
    expect(parseIntervals(log, 'silence', 25)).toEqual([{start: 0, end: 0.8}, {start: 24.1, end: 25}]);
  });
});

describe('checks', () => {
  it('passes a correct 9:16 render and fails a wrong one', () => {
    expect(summarize(checkFormat(INFO, DEFAULT_QC)).level).toBe('pass');
    const wrong = checkFormat({...INFO, width: 1920, height: 1080, duration: 90}, DEFAULT_QC);
    expect(wrong.find((c) => c.id === 'format')?.level).toBe('fail');
    expect(wrong.find((c) => c.id === 'duration')?.level).toBe('warn');
  });

  it('checks loudness, peak and silent lead-in', () => {
    const ok = checkAudio({integrated: -16.2, lra: 4, truePeak: -1.5}, [], INFO.duration, DEFAULT_QC);
    expect(summarize(ok).level).toBe('pass');
    const bad = checkAudio({integrated: -23, lra: 4, truePeak: 0.2}, [{start: 0, end: 1.4}], INFO.duration, DEFAULT_QC);
    expect(bad.find((c) => c.id === 'loudness')?.level).toBe('fail');
    expect(bad.find((c) => c.id === 'true-peak')?.level).toBe('fail');
    const hot = checkAudio({integrated: -16, lra: 4, truePeak: -0.8}, [], INFO.duration, DEFAULT_QC);
    expect(hot.find((c) => c.id === 'true-peak')?.level).toBe('warn');
    expect(bad.find((c) => c.id === 'lead-silence')?.level).toBe('warn');
  });

  it('flags black frames, freezes and static stretches', () => {
    const results = checkVisual({black: [{start: 10, end: 10.2}], freeze: [{start: 3, end: 7}], still: [{start: 3, end: 7}]}, INFO.duration, DEFAULT_QC);
    expect(results.find((c) => c.id === 'black')?.level).toBe('fail');
    expect(results.find((c) => c.id === 'freeze')?.level).toBe('warn');
    expect(results.find((c) => c.id === 'pacing')?.level).toBe('warn');
  });

  it('ignores a black or frozen tail shorter than the end-card allowance', () => {
    const results = checkVisual({black: [], freeze: [{start: 23.2, end: 25}], still: []}, INFO.duration, DEFAULT_QC);
    expect(results.find((c) => c.id === 'freeze')?.level).toBe('pass');
  });
});

describe('pacing from scene scores', () => {
  it('returns the gaps between significant visual changes', () => {
    const scores = [0, 0.02, 0.001, 0.001, 0.001, 0.03, 0.002, 0.002];
    expect(sceneGaps(scores, 2, 0.01)).toEqual([{start: 0, end: 0.5}, {start: 0.5, end: 2.5}, {start: 2.5, end: 4}]);
  });
});

describe('composition checks', () => {
  it('flags long or briefly shown on-screen text', () => {
    const texts = [
      {id: 'ok', text: 'MENU BARU', from: 0, duration: 45},
      {id: 'long', text: 'satu dua tiga empat lima enam tujuh delapan sembilan', from: 0, duration: 90},
      {id: 'short', text: 'TIGA KATA SAJA', from: 0, duration: 12},
    ];
    const results = checkTexts(texts, 30, DEFAULT_QC);
    expect(results.find((c) => c.id === 'text-words')?.detail).toContain('long');
    expect(results.find((c) => c.id === 'text-hold')?.detail).toContain('short');
    expect(results.find((c) => c.id === 'text-hold')?.level).toBe('fail');
    expect(results.find((c) => c.id === 'text-words')?.level).toBe('fail');
  });

  it('needs at least 25 frames of reading time after the sticker lands, even for short words', () => {
    const results = checkTexts([{id: 'tiny', text: 'OK', from: 0, duration: 14 + 20}], 30, DEFAULT_QC);
    expect(results.find((c) => c.id === 'text-hold')?.level).toBe('fail');
    expect(holdNeeded('OK', 30, DEFAULT_QC)).toBeCloseTo(25 / 30);
  });

  it('ignores a single-sample hit (text whipping past the edge during a transition)', () => {
    const results = checkMask([{t: 1, ui: 0, outside: 0}, {t: 1.2, ui: 30, outside: 30}, {t: 1.4, ui: 0, outside: 0}], DEFAULT_QC);
    expect(results.find((c) => c.id === 'safe-zone')?.level).toBe('pass');
    expect(results.find((c) => c.id === 'safe-zone')?.detail).toContain('transien');
  });

  it('fails text boxes inside the Reels UI and warns outside the default text area', () => {
    const results = checkMask([{t: 1, ui: 0, outside: 0}, {t: 2, ui: 0, outside: 12}, {t: 2.2, ui: 0, outside: 12}, {t: 3, ui: 40, outside: 40}, {t: 3.2, ui: 40, outside: 40}], DEFAULT_QC);
    expect(results.find((c) => c.id === 'safe-zone')?.level).toBe('fail');
    expect(results.find((c) => c.id === 'safe-zone')?.detail).toContain('3.0');
    expect(results.find((c) => c.id === 'text-area')?.level).toBe('warn');
  });
});

describe('narration', () => {
  it('measures word error rate on normalised Indonesian text', () => {
    expect(wordErrorRate('Yuk, mampir ke Kedai Contoh!', 'yuk mampir ke kedai contoh')).toBe(0);
    expect(wordErrorRate('satu dua tiga empat', 'satu tiga empat lima')).toBeCloseTo(0.5);
  });

  it('fails narration that drifts from the script', () => {
    expect(checkNarration('kedai luas halaman hijau', 'kedai luas halaman hijau', DEFAULT_QC).level).toBe('pass');
    expect(checkNarration('kedai luas halaman hijau sekali', 'teks lain', DEFAULT_QC).level).toBe('fail');
  });
});

describe('research rules (references/qc.md (video-maker skill))', () => {
  const words = (n: number, span: number) => Array.from({length: n}, (_, i) => ({word: `w${i}`, start: (i / (n - 1)) * span - (i === n - 1 ? 0.3 : 0), end: (i / (n - 1)) * span}));

  it('measures VO pace and the tempo that brings it into 135–160 wpm (Q25)', () => {
    expect(paceWpm([{word: 'a', start: 0, end: 0.5}, {word: 'b', start: 1, end: 30}])).toBeCloseTo(4);
    expect(checkPace(words(50, 20), DEFAULT_QC).level).toBe('pass');
    expect(checkPace(words(60, 20), DEFAULT_QC).level).toBe('warn');
    expect(tempoForPace(128, 135, 160)).toBeCloseTo(138 / 128);
    expect(tempoForPace(170, 135, 160)).toBeCloseTo(157 / 170);
    expect(tempoForPace(150, 135, 160)).toBe(1);
  });

  it('checks the hook, the project mention, one CTA and SFX density (Q05, Q06, Q09, Q13, Q29)', () => {
    const texts = [{id: 'a', text: 'KEDAI', from: 3, duration: 60}];
    const ok = checkStructure({cta: {from: 600, to: 720}, projectAt: 3.5, sfx: [2, 60, 120]}, texts, 0.1, 30, 720, DEFAULT_QC);
    expect(ok.every((c) => c.level === 'pass')).toBe(true);
    const bad = checkStructure({cta: {from: 690, to: 720}, projectAt: 9, sfx: Array.from({length: 30}, (_, i) => i * 20)}, [{...texts[0], from: 60}], 0.9, 30, 720, DEFAULT_QC);
    expect(bad.find((c) => c.id === 'hook-text')?.level).toBe('warn');
    expect(bad.find((c) => c.id === 'project-early')?.level).toBe('fail');
    expect(bad.find((c) => c.id === 'cta')?.level).toBe('fail');
    expect(bad.find((c) => c.id === 'sfx-density')?.level).toBe('warn');
    expect(bad.find((c) => c.id === 'hook-sound')?.level).toBe('pass');
  });

  it('wants music 8–12 LU under the voice; fails above −6 LU, warns far below (Q27)', () => {
    expect(checkMusicGap(-16, -26, DEFAULT_QC).level).toBe('pass');
    expect(checkMusicGap(-16, -21, DEFAULT_QC).level).toBe('fail');
    expect(checkMusicGap(-16, -23, DEFAULT_QC).level).toBe('warn');
    expect(checkMusicGap(-16, -40, DEFAULT_QC).level).toBe('warn');
  });

  it('never passes what it could not measure', () => {
    expect(checkPace([{word: 'a', start: Number.NaN, end: 1}, {word: 'b', start: 1, end: 2}], DEFAULT_QC).level).toBe('warn');
    expect(checkMask([], DEFAULT_QC)[0].level).toBe('fail');
    expect(checkVisual({black: [], freeze: [], still: []}, 25, DEFAULT_QC).find((c) => c.id === 'rhythm')?.level).toBe('warn');
  });

  it('warns when the median gap between visual events is slow (Q15)', () => {
    expect(medianGap([{start: 0, end: 1}, {start: 1, end: 4}, {start: 4, end: 6}])).toBe(2);
    const slow = checkVisual({black: [], freeze: [], still: [{start: 0, end: 3.2}, {start: 3.2, end: 6.4}]}, 25, DEFAULT_QC);
    expect(slow.find((c) => c.id === 'rhythm')?.level).toBe('warn');
  });
});
