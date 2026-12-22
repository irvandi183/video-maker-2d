import type {ReactElement} from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {MediaFill, useUnit} from '../../components/promo/primitives';
import {ease} from '../../lib/easing';
import type {VideoFormat} from '../../lib/formats';
import {cycle} from '../../lib/promo-layout';
import {progress} from '../../lib/timing';
import {DISPLAY_FONT, displayWeights} from '../../theme/display-font';
import {promo} from '../../theme/promo';
import type {MediaItem} from './layout-types';

export type Photo = MediaItem & {caption: string};

export type PolaroidStackProps = {
  kicker: string;
  /** Use "\n" for a line break. */
  title: string;
  photos: Photo[];
  brandColor: string;
  brandDark: string;
  accent: string;
  format: VideoFormat;
  durationSec: number;
  background: string;
};

const SLOTS = [
  {x: 60, y: 580, r: -7},
  {x: 520, y: 840, r: 6},
  {x: 80, y: 1190, r: -3},
] as const;
const T = {title: 0, first: 10, step: 8} as const;

function Polaroid({photo, index}: {photo: Photo; index: number}): ReactElement {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const unit = useUnit();
  const slot = cycle(SLOTS, index);
  const start = T.first + index * T.step;
  const toss = spring({frame: frame - start, fps, config: {damping: 13, stiffness: 120}});
  const zoom = 1.1 - 0.1 * progress(frame, start, durationInFrames - start);
  return (
    <div
      style={{
        position: 'absolute', left: slot.x * unit, top: slot.y * unit, width: 520 * unit, padding: `${22 * unit}px ${22 * unit}px ${92 * unit}px`,
        background: promo.colors.white, boxShadow: promo.shadow,
        transform: `translate(${(1 - toss) * (index % 2 === 0 ? -300 : 300) * unit}px, ${(1 - toss) * 1300 * unit}px) rotate(${slot.r + (1 - toss) * slot.r * 5}deg)`,
      }}
    >
      <div style={{position: 'relative', height: 400 * unit, overflow: 'hidden'}}>
        <MediaFill src={photo.src} label={photo.label} tone={index} zoom={zoom} trimStartSec={photo.trimStartSec} />
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 22 * unit, textAlign: 'center', fontFamily: DISPLAY_FONT, fontWeight: displayWeights.light, fontStyle: 'italic', fontSize: 44 * unit, color: promo.colors.ink}}>
        {photo.caption}
      </div>
    </div>
  );
}

/** #19 Polaroid stack: brand background, big title, 2–3 framed photos tossed in at a tilt. */
export function PolaroidStack(props: PolaroidStackProps): ReactElement {
  const frame = useCurrentFrame();
  const unit = useUnit();
  const head = progress(frame, T.title, 12, ease.outCubic);
  return (
    <AbsoluteFill style={{background: `linear-gradient(170deg, ${props.brandColor}, ${props.brandDark})`}}>
      <div style={{position: 'absolute', top: 150 * unit, left: 80 * unit, fontFamily: DISPLAY_FONT, opacity: head, transform: `translateY(${(1 - head) * -50 * unit}px)`}}>
        <div style={{fontWeight: displayWeights.extrabold, fontSize: 40 * unit, letterSpacing: '0.12em', color: props.accent, textTransform: 'uppercase'}}>{props.kicker}</div>
        {props.title.split('\n').map((line, i) => (
          <div key={i} style={{fontWeight: displayWeights.black, fontSize: 150 * unit, lineHeight: 0.92, letterSpacing: '-0.02em', color: promo.colors.white}}>
            {line}
          </div>
        ))}
      </div>
      {props.photos.slice(0, SLOTS.length).map((photo, i) => (
        <Polaroid key={`${photo.label}-${i}`} photo={photo} index={i} />
      ))}
    </AbsoluteFill>
  );
}
