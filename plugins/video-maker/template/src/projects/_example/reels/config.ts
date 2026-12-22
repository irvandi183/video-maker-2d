import {spreadWords, chunkWords, type CaptionWord} from '../../../lib/caption-chunks';
import {sec} from '../../../lib/timing';

/** Everything that changes per video lives here: copy this folder to src/projects/<slug>/ and edit. */
export const FPS = 30;
export const SIZE = {width: 1080, height: 1920} as const;

export const COPY = {
  brand: 'NAMA BRAND',
  hook: {light: 'Ngopi enak', bold: 'tapi', hero: 'HEMAT?', chip: 'Ada di sini'},
  points: [
    {icon: 'store', text: '4 pilihan kopi'},
    {icon: 'clock', text: '3 menu sarapan'},
    {icon: 'users', text: 'Meja buat kerja'},
  ],
  offer: {light: 'Mulai', bold: 'cuma', value: 15, unit: 'RIBU'},
  cta: 'Mampir hari ini!',
} as const;

/**
 * Seconds of the finished video. With a voice-over, use the start and end of each spoken line (see silencedetect in
 * the render guide); `say` is what is spoken and becomes the captions.
 */
export const SCENES = [
  {id: 'hook', start: 0, end: 3.6, say: 'Lagi cari tempat ngopi yang nyaman, tapi tetap hemat?'},
  {id: 'points', start: 3.6, end: 9.2, say: 'Di sini ada empat pilihan kopi, tiga menu sarapan, dan meja luas buat kerja.'},
  {id: 'offer', start: 9.2, end: 11.6, say: 'Mulainya cuma lima belas ribu.'},
  {id: 'cta', start: 11.6, end: 14, say: 'Yuk, mampir hari ini!'},
] as const;

export type SceneId = (typeof SCENES)[number]['id'];

const LEAD_S = 0.2;
/** Speech ends early enough for the last caption to leave before the scene whip. */
const TAIL_S = 0.45;
const CAPTION_LINGER = 3;

/** Frame window of a scene. */
export function sceneFrames(id: SceneId): {from: number; duration: number} {
  const scene = SCENES.find((s) => s.id === id) ?? SCENES[0];
  const from = sec(scene.start, FPS);
  return {from, duration: sec(scene.end, FPS) - from};
}

const words: CaptionWord[] = SCENES.flatMap((s) => spreadWords(s.say, sec(s.start + LEAD_S, FPS), sec(s.end - TAIL_S, FPS), s.id));
export const CAPTIONS = chunkWords(words, {linger: CAPTION_LINGER});
export const DURATION = sec(SCENES[SCENES.length - 1].end, FPS);
