import {describe, expect, it} from 'vitest';
import {
  alignmentToWords,
  estimateSeconds,
  hasAudioTags,
  parseAlignment,
  parseNarrationScript,
  parseRangeSetting,
  parseSfxKit,
  parseUnitSetting,
  stripAudioTags,
  supportsAudioTags,
  supportsStyleSettings,
  ttsEndpoint,
} from '../src/lib/narration';

function alignmentOf(text: string): ReturnType<typeof parseAlignment> {
  const characters = [...text];
  return parseAlignment({
    characters,
    character_start_times_seconds: characters.map((_, i) => i / 10),
    character_end_times_seconds: characters.map((_, i) => (i + 1) / 10),
  });
}

describe('audio tags', () => {
  it('strips tags for subtitles and estimates', () => {
    expect(stripAudioTags('[warm, inviting tone] Halaman  luas. [soft chuckle] Betah!')).toBe('Halaman luas. Betah!');
    expect(estimateSeconds('[excited] satu dua tiga empat lima')).toBe(2);
  });

  it('detects tags and which models understand them', () => {
    expect(hasAudioTags('[excited] Halo')).toBe(true);
    expect(hasAudioTags('Halo [] dunia')).toBe(false);
    expect(supportsAudioTags('eleven_v4')).toBe(true);
    expect(supportsAudioTags('eleven_v4_turbo')).toBe(true);
    expect(supportsAudioTags('eleven_v3')).toBe(true);
    expect(supportsAudioTags('eleven_multilingual_v2')).toBe(false);
    expect(supportsAudioTags('eleven_v30')).toBe(false);
  });

  it('drops tag characters from word timings', () => {
    const words = alignmentOf('[warm tone] Kedai luas[soft chuckle]betah').characters;
    expect(alignmentToWords(alignmentOf(words.join(''))).map((w) => w.word)).toEqual(['Kedai', 'luas', 'betah']);
  });

  it('rejects a line that is only tags', () => {
    expect(() => parseNarrationScript([{id: 'a', text: '[excited]'}])).toThrow(/audio tags alone/);
  });
});

describe('parseSfxKit', () => {
  it('accepts cues with optional duration', () => {
    expect(parseSfxKit([{id: 'pop', text: ' pop '}, {id: 'whoosh', text: 'whoosh', duration: 1}])).toEqual([
      {id: 'pop', text: 'pop'},
      {id: 'whoosh', text: 'whoosh', duration: 1},
    ]);
  });

  it('rejects bad kits', () => {
    expect(() => parseSfxKit([])).toThrow(/non-empty/);
    expect(() => parseSfxKit([{id: 'a', text: ''}])).toThrow(/non-empty "text"/);
    expect(() => parseSfxKit([{id: '../a', text: 'x'}])).toThrow(/may only contain/);
    expect(() => parseSfxKit([{id: 'a', text: 'x', duration: 60}])).toThrow(/between 0.5 and 30/);
    expect(() => parseSfxKit([{id: 'a', text: 'x'}, {id: 'a', text: 'y'}])).toThrow(/Duplicate/);
  });

  it('validates the repo SFX kit', async () => {
    const {readFileSync} = await import('node:fs');
    const kit = JSON.parse(readFileSync('src/audio/sfx-kit.json', 'utf8')) as unknown;
    expect(parseSfxKit(kit).length).toBeGreaterThanOrEqual(8);
  });
});

describe('parseRangeSetting / supportsStyleSettings', () => {
  it('validates custom ranges such as speed', () => {
    expect(parseRangeSetting('speed', '1.1', 0.7, 1.2)).toBe(1.1);
    expect(() => parseRangeSetting('speed', '1.5', 0.7, 1.2)).toThrow(/between 0.7 and 1.2/);
  });

  it('knows v4 has no style/speed settings', () => {
    expect(supportsStyleSettings('eleven_v4')).toBe(false);
    expect(supportsStyleSettings('eleven_v4_turbo')).toBe(false);
    expect(supportsStyleSettings('eleven_multilingual_v2')).toBe(true);
    expect(supportsStyleSettings('eleven_v3')).toBe(true);
  });
});

describe('parseUnitSetting', () => {
  it('accepts 0–1 numbers and passes through undefined', () => {
    expect(parseUnitSetting('stability', '0.4')).toBe(0.4);
    expect(parseUnitSetting('stability', undefined)).toBeUndefined();
  });

  it('rejects values outside 0–1', () => {
    expect(() => parseUnitSetting('stability', '1.5')).toThrow(/between 0 and 1/);
    expect(() => parseUnitSetting('similarity', 'abc')).toThrow(/between 0 and 1/);
  });
});

describe('parseNarrationScript', () => {
  it('accepts an array of lines and trims text', () => {
    expect(parseNarrationScript([{id: 's01', text: '  Halo  '}])).toEqual([{id: 's01', text: 'Halo'}]);
  });

  it('accepts {lines: [...]} and keeps per-line voice', () => {
    expect(parseNarrationScript({lines: [{id: 'a', text: 'x', voice: 'v1'}]})).toEqual([{id: 'a', text: 'x', voice: 'v1'}]);
  });

  it('rejects empty or malformed scripts', () => {
    expect(() => parseNarrationScript([])).toThrow(/non-empty/);
    expect(() => parseNarrationScript({})).toThrow(/non-empty/);
    expect(() => parseNarrationScript([{id: 1, text: 'x'}])).toThrow(/string "id"/);
    expect(() => parseNarrationScript([{id: 'a', text: '   '}])).toThrow(/empty/);
    expect(() => parseNarrationScript([{id: 'a', text: 'x', voice: 5}])).toThrow(/voice/);
  });

  it('rejects ids that are unsafe as file names', () => {
    expect(() => parseNarrationScript([{id: '../evil', text: 'x'}])).toThrow(/may only contain/);
  });

  it('rejects duplicate ids', () => {
    expect(() => parseNarrationScript([{id: 'a', text: 'x'}, {id: 'a', text: 'y'}])).toThrow(/Duplicate/);
  });
});

const ALIGNMENT = {
  characters: ['H', 'a', 'i', ' ', 'k', 'a', 'k', '!'],
  character_start_times_seconds: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7],
  character_end_times_seconds: [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8],
};

describe('parseAlignment / alignmentToWords', () => {
  it('groups characters into timed words', () => {
    expect(alignmentToWords(parseAlignment(ALIGNMENT))).toEqual([
      {word: 'Hai', start: 0, end: 0.3},
      {word: 'kak!', start: 0.4, end: 0.8},
    ]);
  });

  it('ignores leading and repeated whitespace', () => {
    const a = parseAlignment({
      characters: [' ', 'A', ' ', ' ', 'B'],
      character_start_times_seconds: [0, 0.1, 0.2, 0.3, 0.4],
      character_end_times_seconds: [0.1, 0.2, 0.3, 0.4, 0.5],
    });
    expect(alignmentToWords(a).map((w) => w.word)).toEqual(['A', 'B']);
  });

  it('rejects malformed alignment', () => {
    expect(() => parseAlignment(null)).toThrow(/characters/);
    expect(() => parseAlignment({characters: ['a'], character_start_times_seconds: ['x'], character_end_times_seconds: [1]})).toThrow(/invalid/);
    expect(() => parseAlignment({characters: ['a', 'b'], character_start_times_seconds: [0], character_end_times_seconds: [1]})).toThrow(/lengths/);
  });
});

describe('estimateSeconds', () => {
  it('estimates from word count', () => {
    expect(estimateSeconds('satu dua tiga empat lima')).toBe(2);
    expect(estimateSeconds('satu dua', 1)).toBe(2);
  });

  it('returns 0 for empty text or invalid rate', () => {
    expect(estimateSeconds('   ')).toBe(0);
    expect(estimateSeconds('halo', 0)).toBe(0);
  });
});

describe('ttsEndpoint', () => {
  it('builds plain and timestamped URLs', () => {
    expect(ttsEndpoint('abc123', {timestamps: false, outputFormat: 'mp3_44100_128'})).toBe(
      'https://api.elevenlabs.io/v1/text-to-speech/abc123?output_format=mp3_44100_128',
    );
    expect(ttsEndpoint('abc123', {timestamps: true, outputFormat: 'mp3_44100_128'})).toContain('/abc123/with-timestamps?');
  });

  it('rejects voice ids that could alter the URL', () => {
    expect(() => ttsEndpoint('abc/../x', {timestamps: false, outputFormat: 'mp3_44100_128'})).toThrow(/Invalid voice/);
  });
});
