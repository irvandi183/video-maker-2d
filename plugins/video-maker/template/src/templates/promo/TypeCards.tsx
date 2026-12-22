import type {ReactElement} from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {MediaFill, OutlinedText, Sheen, useUnit} from '../../components/promo/primitives';
import {ease} from '../../lib/easing';
import type {VideoFormat} from '../../lib/formats';
import {sheenPosition} from '../../lib/motion-fx';
import {cycle} from '../../lib/promo-layout';
import {progress} from '../../lib/timing';
import {DISPLAY_FONT, displayWeights} from '../../theme/display-font';
import {promo} from '../../theme/promo';

export type TypeCard = {
  name: string;
  price: string;
  spec: string;
  /** Optional photo/footage path inside public/. */
  image?: string;
};

export type TypeCardsProps = {
  kicker: string;
  heading: string;
  cards: TypeCard[];
  brandColor: string;
  accent: string;
  format: VideoFormat;
  durationSec: number;
  background: string;
};

const SLOTS = [
  {x: 70, y: 430, r: -4},
  {x: 440, y: 800, r: 3},
  {x: 110, y: 1170, r: -2},
] as const;
const T = {heading: 0, first: 10, step: 9, exit: 12} as const;

function Card({card, index, brandColor, accent}: {card: TypeCard; index: number; brandColor: string; accent: string}): ReactElement {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const unit = useUnit();
  const slot = cycle(SLOTS, index);
  const start = T.first + index * T.step;
  const rise = spring({frame: frame - start, fps, config: {damping: 13, stiffness: 140}});
  const pill = spring({frame: frame - start - 10, fps, config: {damping: 9, stiffness: 220}});
  const exitStart = durationInFrames - T.exit - (SLOTS.length - 1 - index) * 3;
  const exit = progress(frame, exitStart, T.exit, ease.inCubic);
  const bob = Math.sin((frame - start) / 22 + index) * 5 * unit * rise;
  const rotate = slot.r + (1 - rise) * slot.r * 4;
  return (
    <div
      style={{
        position: 'absolute', left: slot.x * unit, top: slot.y * unit, width: 560 * unit, padding: 18 * unit,
        background: promo.colors.white, borderRadius: promo.radius.card * unit, boxShadow: promo.shadow, overflow: 'hidden',
        transform: `translateY(${(1 - rise) * 700 * unit + bob + exit * 1400 * unit}px) rotate(${rotate}deg)`,
      }}
    >
      <div style={{position: 'relative', height: 190 * unit, borderRadius: 18 * unit, overflow: 'hidden'}}>
        <MediaFill src={card.image} label={card.name} tone={index} zoom={1.08 - 0.08 * rise} />
      </div>
      <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 * unit, fontFamily: DISPLAY_FONT}}>
        <div>
          <div style={{fontWeight: displayWeights.black, fontSize: 60 * unit, color: promo.colors.ink, lineHeight: 1}}>{card.name}</div>
          <div style={{fontWeight: displayWeights.medium, fontSize: 28 * unit, color: promo.colors.inkSoft, marginTop: 6 * unit}}>{card.spec}</div>
        </div>
        <div style={{padding: `${12 * unit}px ${20 * unit}px`, borderRadius: 16 * unit, background: brandColor, color: promo.colors.white, fontWeight: displayWeights.extrabold, fontSize: 32 * unit, textAlign: 'right', lineHeight: 1.05, transform: `scale(${pill}) rotate(${(1 - pill) * 12}deg)`}}>
          <div style={{fontSize: 20 * unit, fontWeight: displayWeights.semibold, color: accent}}>MULAI</div>
          {card.price}
        </div>
      </div>
      <Sheen position={sheenPosition(frame, start + 22, 16)} />
    </div>
  );
}

/** #10 Floating type cards: heading, then up to 3 cards rise and settle at different tilts. */
export function TypeCards(props: TypeCardsProps): ReactElement {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const unit = useUnit();
  const head = progress(frame, T.heading, 12, ease.outBack);
  const exit = progress(frame, durationInFrames - T.exit, T.exit, ease.inCubic);
  return (
    <AbsoluteFill style={{background: props.background}}>
      <div style={{position: 'absolute', top: 210 * unit, left: 70 * unit, opacity: 1 - exit, transform: `translateY(${(1 - head) * -60 * unit}px)`}}>
        <div style={{fontFamily: DISPLAY_FONT, fontWeight: displayWeights.extrabold, fontSize: 40 * unit, letterSpacing: '0.12em', color: props.accent, textTransform: 'uppercase', textShadow: `0 ${3 * unit}px ${10 * unit}px ${promo.colors.shadow}`}}>
          {props.kicker}
        </div>
        <OutlinedText size={120} color={props.brandColor} outline={promo.colors.white}>{props.heading}</OutlinedText>
      </div>
      {props.cards.slice(0, SLOTS.length).map((card, i) => (
        <Card key={`${card.name}-${i}`} card={card} index={i} brandColor={props.brandColor} accent={props.accent} />
      ))}
    </AbsoluteFill>
  );
}
