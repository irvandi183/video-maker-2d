import type {ReactElement} from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {OutlinedText, Sheen, useUnit} from '../../components/promo/primitives';
import {ease} from '../../lib/easing';
import type {VideoFormat} from '../../lib/formats';
import {dampedSwing, sheenPosition} from '../../lib/motion-fx';
import {progress} from '../../lib/timing';
import {DISPLAY_FONT, displayWeights} from '../../theme/display-font';
import {promo} from '../../theme/promo';

export type StickerTitleProps = {
  brand: string;
  kickerLight: string;
  kickerBold: string;
  title: string;
  subtitle: string;
  /** Hang-tag lines; empty `tagValue` hides the tag. */
  tagTop: string;
  tagValue: string;
  tagUnit: string;
  tagBottom: string;
  brandColor: string;
  brandDark: string;
  accent: string;
  /** Vertical position of the kicker line in design px (1080×1920 frame). */
  top: number;
  format: VideoFormat;
  durationSec: number;
  background: string;
};

const T = {kicker: 0, words: 6, wordStep: 4, subtitle: 16, tagDrop: 24, tagSwing: 34, sheen: 54, exit: 10} as const;

function Word({text, delay, size, color, outline}: {text: string; delay: number; size: number; color: string; outline: string}): ReactElement {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: frame - delay, fps, config: {damping: 9, stiffness: 190, mass: 0.7}});
  return (
    <span style={{display: 'inline-block', transform: `scale(${0.2 + 0.8 * s}) rotate(${(1 - s) * -8}deg)`, opacity: Math.min(1, s * 3)}}>
      <OutlinedText size={size} color={color} outline={outline}>{text}</OutlinedText>
    </span>
  );
}

function HangTag(props: StickerTitleProps): ReactElement {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const unit = useUnit();
  const drop = spring({frame: frame - T.tagDrop, fps, config: {damping: 14, stiffness: 160}});
  // Negative angle = swings out to the right first, away from the headline.
  const angle = frame < T.tagSwing ? -22 * drop : dampedSwing(frame - T.tagSwing, fps, {amplitudeDeg: -22, frequencyHz: 1.1, decay: 2});
  const string = 70 * unit;
  return (
    <div style={{position: 'absolute', right: 40 * unit, top: 40 * unit, opacity: frame < T.tagDrop ? 0 : 1, transformOrigin: `50% ${-string}px`, transform: `translateY(${(1 - drop) * -1500 * unit}px) rotate(${angle + 6}deg)`}}>
      <div style={{position: 'absolute', left: '50%', top: -string, width: 4 * unit, height: string + 12 * unit, background: promo.colors.string}} />
      <div style={{position: 'relative', overflow: 'hidden', width: 300 * unit, padding: `${20 * unit}px ${14 * unit}px`, background: props.accent, color: props.brandDark, textAlign: 'center', fontFamily: DISPLAY_FONT, borderRadius: 10 * unit, boxShadow: promo.shadow}}>
        <div style={{position: 'absolute', left: '50%', top: 12 * unit, width: 16 * unit, height: 16 * unit, marginLeft: -8 * unit, borderRadius: '50%', background: promo.colors.white}} />
        <div style={{marginTop: 18 * unit, fontWeight: displayWeights.extrabold, fontSize: 26 * unit, letterSpacing: '0.06em', textTransform: 'uppercase'}}>{props.tagTop}</div>
        <div style={{fontWeight: displayWeights.black, fontSize: 132 * unit, lineHeight: 1}}>
          {props.tagValue}
          <span style={{fontSize: 44 * unit, verticalAlign: 'super'}}>{props.tagUnit}</span>
        </div>
        <div style={{fontWeight: displayWeights.extrabold, fontSize: 26 * unit, letterSpacing: '0.04em', textTransform: 'uppercase'}}>{props.tagBottom}</div>
        <Sheen position={sheenPosition(frame, T.sheen, 18)} />
      </div>
    </div>
  );
}

/** #01 Sticker outline promo: kicker → headline pop per word → subtitle → hang tag swings in. */
export function StickerTitle(props: StickerTitleProps): ReactElement {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const unit = useUnit();
  const kicker = progress(frame, T.kicker, 10, ease.outCubic);
  const sub = spring({frame: frame - T.subtitle, fps, config: {damping: 11, stiffness: 170}});
  const exit = progress(frame, durationInFrames - T.exit, T.exit, ease.inCubic);
  const words = props.title.split(' ');

  return (
    <AbsoluteFill style={{background: props.background}}>
      {props.brand ? (
        <div style={{position: 'absolute', top: 120 * unit, left: 70 * unit, fontFamily: DISPLAY_FONT, fontWeight: displayWeights.black, fontSize: 30 * unit, letterSpacing: '0.08em', color: props.brandColor, opacity: kicker * (1 - exit)}}>
          {props.brand}
        </div>
      ) : null}
      <div style={{position: 'absolute', top: props.top * unit, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: 1 - exit, transform: `scale(${1 - 0.08 * exit})`}}>
        <div style={{overflow: 'hidden', paddingBottom: 6 * unit}}>
          <div style={{transform: `translateY(${(1 - kicker) * 110}%)`, fontFamily: DISPLAY_FONT, fontSize: 56 * unit, color: promo.colors.ink}}>
            <span style={{fontWeight: displayWeights.light, fontStyle: 'italic'}}>{props.kickerLight} </span>
            <span style={{fontWeight: displayWeights.extrabold, color: props.brandDark}}>{props.kickerBold}</span>
          </div>
        </div>
        <div style={{display: 'flex', gap: 34 * unit, marginTop: 4 * unit}}>
          {words.map((w, i) => (
            <Word key={`${w}-${i}`} text={w} delay={T.words + i * T.wordStep} size={208} color={props.brandColor} outline={promo.colors.white} />
          ))}
        </div>
        <div style={{position: 'relative', marginTop: -6 * unit, transform: `translateY(${(1 - sub) * 40 * unit}px) scale(${0.6 + 0.4 * sub})`, opacity: Math.min(1, sub * 2)}}>
          <OutlinedText size={92} color={props.brandDark} outline={promo.colors.white} weight={displayWeights.extrabold}>
            {props.subtitle}
          </OutlinedText>
        </div>
        <div style={{position: 'relative', width: '100%', transform: `translateY(${exit * -600 * unit}px)`}}>
          {props.tagValue ? <HangTag {...props} /> : null}
        </div>
      </div>
    </AbsoluteFill>
  );
}
