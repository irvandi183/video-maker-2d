import type {AnchorSheet} from '../../../lib/anchors';
import {chunkWords, spreadWords, type CaptionWord} from '../../../lib/caption-chunks';
import {sec} from '../../../lib/timing';
import anchorSheet from './anchors.json';
import sheet from './beats.json';

/** Copy this folder to src/projects/<slug>/ together with blender/scenes/coffee_shop.py, then edit both. */
export const FPS = sheet.fps;
export const DURATION = sheet.totalFrames;
export const SIZE = {width: 1080, height: 1920} as const;
export const ANCHORS: AnchorSheet = anchorSheet;

export type Beat = keyof typeof sheet.beats;

/** Frame of a beat plus an offset in seconds. Blender uses the same beats.json, so picture and labels agree. */
export function at(beat: Beat, offset = 0): number {
  return sec(sheet.beats[beat] + offset, FPS);
}

export const LAYOUT = {header: 272, caption: 1392, button: 400} as const;

export const COPY = {
  hook: {kicker: 'Bikin kedai kopi kecil', title: 'isinya apa?'},
  button: 'Simpan buat nanti',
} as const;

export const STEPS = [
  {n: 1, title: 'Meja bar', sub: 'tempat pesan dan bayar', from: at('bar', -0.12), to: at('mesin', -0.12)},
  {n: 2, title: 'Mesin kopi', sub: 'espresso dan gilingan', from: at('mesin', -0.12), to: at('meja', -0.12)},
  {n: 3, title: 'Dua meja', sub: 'enam kursi', from: at('meja', -0.12), to: at('lampu', -0.12)},
  {n: 4, title: 'Lampu', sub: 'hangat di malam hari', from: at('lampu', -0.12), to: at('jadi', -0.3)},
] as const;

/** The sky is dark enough for white text from here on. */
export const NIGHT_FROM = at('lampu', 0.4);

export const CARDS = [
  {anchor: 'machine', title: 'Mesin espresso', sub: '2 grup', x: 90, y: 560, width: 370, side: 'bottom', from: at('mesin', 0.3), to: at('meja', -0.35)},
  {anchor: 'grinder', title: 'Gilingan', sub: 'biji segar', x: 590, y: 500, width: 270, side: 'bottom', from: at('mesin', 0.5), to: at('meja', -0.35)},
] as const;

/** What is said between two beats. Without a voice-over the words are spread evenly to make the captions. */
const LINES = [
  {start: 0.15, end: 2.1, say: 'Kedai kopi kecil itu isinya apa aja?'},
  {start: 2.3, end: 3.7, say: 'Yuk, buka atapnya.'},
  {start: 3.9, end: 5.6, say: 'Meja bar buat terima pesanan.'},
  {start: 5.8, end: 7.6, say: 'Mesin espresso dan gilingan di belakangnya.'},
  {start: 7.8, end: 9.4, say: 'Dua meja dengan enam kursi.'},
  {start: 9.6, end: 11.1, say: 'Lampu hangat buat malam.'},
  {start: 11.4, end: 13.2, say: 'Jadi deh, siap dibuka!'},
] as const;

const words: CaptionWord[] = LINES.flatMap((l) => spreadWords(l.say, sec(l.start, FPS), sec(l.end, FPS), l.say));
export const CAPTIONS = chunkWords(words, {linger: 4});
