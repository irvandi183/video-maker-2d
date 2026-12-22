import type {ReactElement} from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Sheen, useUnit} from '../../components/promo/primitives';
import {countUp} from '../../lib/counter';
import {ease} from '../../lib/easing';
import type {VideoFormat} from '../../lib/formats';
import {dampedSwing, outlineShadow, sheenPosition} from '../../lib/motion-fx';
import {progress} from '../../lib/timing';
import {DISPLAY_FONT, displayWeights} from '../../theme/display-font';
import {promo} from '../../theme/promo';

export type PriceTagProps = {
  label: string;
  /** Number that counts up, e.g. 300. */
  value: number;
  /** Text after the number, e.g. "Jt-an". */
  unit: string;
  /** Round sticker on the tag corner, e.g. "DP 0%"; empty hides it. */
  badge: string;
  /** Two short lines beside the tag, e.g. "Paket Hemat" / "Semua cabang"; empty hides them. */
  captionTop: string;
  captionBottom: string;
  tagColor: string;
  textColor: string;
  badgeColor: string;
  /** Anchor point of the string in design px. */
  anchorX: number;
  anchorY: number;
  format: VideoFormat;
  durationSec: number;
  background: string;
};

const T = {drop: 0, swing: 12, count: 10, badge: 30, sheen: 44, caption: 24, exit: 12} as const;
const STRING = 130;
const TAG_W = 560;

function Badge({text, color, delay}: {text: string; color: string; delay: number}): ReactElement {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const unit = useUnit();
  const s = spring({frame: frame - delay, fps, config: {damping: 8, stiffness: 200}});
  return (
    <div style={{position: 'absolute', right: -70 * unit, top: 20 * unit, width: 150 * unit, height: 150 * unit, borderRadius: '50%', background: color, border: `${7 * unit}px solid ${promo.colors.white}`, display: 'grid', placeItems: 'center', boxShadow: promo.shadowSoft, transform: `scale(${s}) rotate(${14 + (1 - s) * -140}deg)`}}>
      <span style={{fontFamily: DISPLAY_FONT, fontWeight: displayWeights.black, fontSize: 38 * unit, color: promo.colors.white, textAlign: 'center', lineHeight: 0.95}}>{text}</span>
    </div>
  );
}

function Tag(props: PriceTagProps): ReactElement {
  const frame = useCurrentFrame();
  const unit = useUnit();
  const count = progress(frame, T.count, 18, ease.outCubic);
  return (
    <div style={{position: 'absolute', left: (-TAG_W / 2) * unit, top: STRING * unit - 30 * unit, width: TAG_W * unit, filter: `drop-shadow(0 ${12 * unit}px ${10 * unit}px ${promo.colors.shadow})`}}>
      <div style={{position: 'relative', overflow: 'hidden', padding: `${70 * unit}px ${30 * unit}px ${34 * unit}px`, background: props.tagColor, color: props.textColor, textAlign: 'center', fontFamily: DISPLAY_FONT, clipPath: 'polygon(22% 0, 78% 0, 100% 16%, 100% 100%, 0 100%, 0 16%)'}}>
        <div style={{position: 'absolute', left: '50%', top: 22 * unit, width: 26 * unit, height: 26 * unit, marginLeft: -13 * unit, borderRadius: '50%', background: promo.colors.white}} />
        <div style={{fontWeight: displayWeights.extrabold, fontSize: 34 * unit, letterSpacing: '0.12em', textTransform: 'uppercase'}}>{props.label}</div>
        <div style={{display: 'flex', alignItems: 'flex-start', justifyContent: 'center', lineHeight: 0.9}}>
          <span style={{fontWeight: displayWeights.black, fontSize: 176 * unit, fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.03em'}}>{countUp(0, props.value, count)}</span>
          <span style={{fontWeight: displayWeights.black, fontSize: 54 * unit, marginTop: 22 * unit, marginLeft: 8 * unit, whiteSpace: 'nowrap'}}>{props.unit}</span>
        </div>
        <Sheen position={sheenPosition(frame, T.sheen, 16)} />
      </div>
      {props.badge ? <Badge text={props.badge} color={props.badgeColor} delay={T.badge} /> : null}
    </div>
  );
}

/** #11 Hanging price tag: drops on its string, swings with damped physics, price counts up. */
export function PriceTag(props: PriceTagProps): ReactElement {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const unit = useUnit();
  const drop = spring({frame: frame - T.drop, fps, config: {damping: 15, stiffness: 150}});
  const swing = frame < T.swing ? -24 * drop : dampedSwing(frame - T.swing, fps, {amplitudeDeg: -24, frequencyHz: 0.95, decay: 1.9});
  const exit = progress(frame, durationInFrames - T.exit, T.exit, ease.inCubic);
  const caption = progress(frame, T.caption, 10, ease.outCubic) * (1 - exit);
  const line = (text: string, size: number, weight: number): ReactElement => (
    <div style={{fontFamily: DISPLAY_FONT, fontWeight: weight, fontSize: size * unit, color: promo.colors.white, textShadow: outlineShadow(5 * unit, promo.colors.ink, 16), whiteSpace: 'nowrap'}}>{text}</div>
  );

  return (
    <AbsoluteFill style={{background: props.background}}>
      <div style={{position: 'absolute', left: props.anchorX * unit - 10 * unit, top: props.anchorY * unit - 10 * unit, width: 20 * unit, height: 20 * unit, borderRadius: '50%', background: promo.colors.ink, border: `${4 * unit}px solid ${promo.colors.white}`, opacity: drop * (1 - exit)}} />
      <div style={{position: 'absolute', left: props.anchorX * unit, top: props.anchorY * unit, transformOrigin: '0 0', transform: `translateY(${((1 - drop) * -900 - exit * 1000) * unit}px) rotate(${swing}deg)`}}>
        <div style={{position: 'absolute', left: -2 * unit, top: 0, width: 4 * unit, height: STRING * unit, background: promo.colors.string}} />
        <Tag {...props} />
      </div>
      {props.captionTop ? (
        <div style={{position: 'absolute', left: (props.anchorX + TAG_W / 2 + 110) * unit, top: (props.anchorY + STRING + 110) * unit, opacity: caption, transform: `translateX(${(1 - caption) * 40 * unit}px)`}}>
          {line(props.captionTop, 58, displayWeights.black)}
          {props.captionBottom ? line(props.captionBottom, 38, displayWeights.bold) : null}
        </div>
      ) : null}
    </AbsoluteFill>
  );
}
