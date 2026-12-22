import type {ReactElement} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {currentWordIndex, type CaptionChunk, type CaptionWord} from '../../../lib/caption-chunks';
import {ease} from '../../../lib/easing';
import {mix, progress} from '../../../lib/timing';
import {kinetic, type SceneTone} from '../../../theme/s3-kinetic';
import {Center} from './Type';

const {family, weights} = kinetic.font;

/** Caption band centre: inside y 1150–1400 (safe-zone rule). */
export const CAPTION_Y = 1272;
const SIZE = 58;

const clean = (word: string): string => word.replace(/[.,]+$/, '').toUpperCase();

function Word({word, frame, isCurrent, tone}: {word: CaptionWord; frame: number; isCurrent: boolean; tone: SceneTone}): ReactElement {
  const chip = isCurrent ? progress(frame, word.from, 5, ease.outBack) : 0;
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '8px 16px 4px',
        borderRadius: kinetic.radius.chip,
        background: isCurrent ? tone.chip : 'transparent',
        color: isCurrent ? tone.chipText : tone.text,
        transform: `scale(${isCurrent ? mix(0.9, 1.06, chip) : 1}) rotate(${isCurrent ? -2 : 0}deg)`,
      }}
    >
      {clean(word.word)}
    </span>
  );
}

interface KineticCaptionsProps {
  chunks: readonly CaptionChunk[];
  /** Colours for the frame (scene tone); captions over footage use a tone with a backing plate. */
  toneAt: (frame: number) => SceneTone;
  y?: number;
  /** Optional plate behind the line (for footage backgrounds). */
  plate?: string;
}

/** S3 word-by-word captions: short chunk, current word on a tilted chip, centred in the caption band. */
export function KineticCaptions({chunks, toneAt, y = CAPTION_Y, plate}: KineticCaptionsProps): ReactElement | null {
  const frame = useCurrentFrame();
  const chunk = chunks.find((ch) => frame >= ch.from && frame < ch.to);
  if (!chunk) {
    return null;
  }
  const tone = toneAt(frame);
  const enter = progress(frame, chunk.from, 5, ease.outCubic);
  const current = currentWordIndex(chunk, frame);
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <Center x={540} y={y}>
        <div
          style={{
            display: 'flex',
            gap: 4,
            padding: plate ? '10px 14px' : 0,
            borderRadius: kinetic.radius.sticker,
            background: plate,
            fontFamily: family,
            fontFeatureSettings: kinetic.font.features,
            fontWeight: weights.black,
            fontSize: SIZE,
            lineHeight: 1,
            whiteSpace: 'nowrap',
            opacity: enter,
            transform: `translateY(${Math.round((1 - enter) * 22)}px)`,
          }}
        >
          {chunk.words.map((w, i) => (
            <Word key={`${w.from}-${w.word}`} word={w} frame={frame} isCurrent={i === current} tone={tone} />
          ))}
        </div>
      </Center>
    </AbsoluteFill>
  );
}
