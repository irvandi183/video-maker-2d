import type {ReactElement} from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Icon, type IconName} from '../../components/promo/icons';
import {useUnit} from '../../components/promo/primitives';
import {ease} from '../../lib/easing';
import type {VideoFormat} from '../../lib/formats';
import {landingSquash} from '../../lib/motion-fx';
import {progress} from '../../lib/timing';
import {DISPLAY_FONT, displayWeights} from '../../theme/display-font';
import {promo} from '../../theme/promo';

export type Landmark = {icon: IconName; text: string};

export type LocationPinProps = {
  place: string;
  area: string;
  landmarks: Landmark[];
  pinColor: string;
  brandColor: string;
  /** Ground point under the pin in design px. */
  groundX: number;
  groundY: number;
  format: VideoFormat;
  durationSec: number;
  background: string;
};

const T = {fall: 0, land: 11, ripple: 11, route: 14, card: 18, first: 28, step: 6, exit: 12} as const;
const PIN = 120;

function Ripples({color}: {color: string}): ReactElement {
  const frame = useCurrentFrame();
  const unit = useUnit();
  return (
    <>
      {[0, 7, 14].map((d) => {
        const t = progress(frame, T.ripple + d, 26, ease.outCubic);
        return <div key={d} style={{position: 'absolute', left: -110 * unit, top: -28 * unit, width: 220 * unit, height: 56 * unit, borderRadius: '50%', border: `${4 * unit}px solid ${color}`, opacity: t > 0 ? 1 - t : 0, transform: `scale(${0.2 + 1.6 * t})`}} />;
      })}
    </>
  );
}

function Pin({color}: {color: string}): ReactElement {
  const frame = useCurrentFrame();
  const unit = useUnit();
  const fall = progress(frame, T.fall, T.land - T.fall, ease.inCubic);
  const sq = landingSquash(frame - T.land, 14, 0.28);
  const y = (1 - fall) * -1100 * unit;
  return (
    <div style={{position: 'absolute', left: (-PIN / 2) * unit, top: -PIN * 1.35 * unit, width: PIN * unit, height: PIN * 1.35 * unit, transformOrigin: '50% 100%', transform: `translateY(${y}px) scale(${sq.scaleX}, ${sq.scaleY})`}}>
      <svg viewBox="0 0 24 32" width="100%" height="100%" style={{display: 'block', overflow: 'visible', filter: `drop-shadow(0 ${6 * unit}px ${6 * unit}px ${promo.colors.shadow})`}}>
        <path d="M12 31S2 19.5 2 11.5a10 10 0 0 1 20 0C22 19.5 12 31 12 31z" fill={color} />
        <circle cx={12} cy={11.5} r={4.2} fill={promo.colors.white} />
      </svg>
    </div>
  );
}

function Card(props: LocationPinProps): ReactElement {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const unit = useUnit();
  const wipe = progress(frame, T.card, 12, ease.outCubic);
  return (
    <div style={{position: 'absolute', left: 140 * unit, top: -330 * unit, minWidth: 600 * unit, padding: `${28 * unit}px ${36 * unit}px`, background: promo.colors.white, borderRadius: promo.radius.card * unit, boxShadow: promo.shadow, fontFamily: DISPLAY_FONT, clipPath: `inset(0 ${(1 - wipe) * 100}% 0 0 round ${promo.radius.card * unit}px)`}}>
      <div style={{fontWeight: displayWeights.black, fontSize: 64 * unit, color: promo.colors.ink, lineHeight: 1}}>{props.place}</div>
      <div style={{fontWeight: displayWeights.medium, fontSize: 34 * unit, color: promo.colors.inkSoft, marginTop: 6 * unit}}>{props.area}</div>
      <div style={{display: 'flex', flexDirection: 'column', gap: 12 * unit, marginTop: 20 * unit}}>
        {props.landmarks.slice(0, 3).map((lm, i) => {
          const s = spring({frame: frame - T.first - i * T.step, fps, config: {damping: 12, stiffness: 200}});
          return (
            <div key={`${lm.text}-${i}`} style={{display: 'flex', alignItems: 'center', gap: 16 * unit, opacity: Math.min(1, s * 2), transform: `translateX(${(1 - s) * 60 * unit}px)`}}>
              <div style={{width: 56 * unit, height: 56 * unit, borderRadius: '50%', background: props.brandColor, display: 'grid', placeItems: 'center'}}>
                <Icon name={lm.icon} size={32 * unit} color={promo.colors.white} />
              </div>
              <span style={{fontWeight: displayWeights.bold, fontSize: 36 * unit, color: promo.colors.ink}}>{lm.text}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** #13 Location pin: pin falls, squashes, ripples; a dashed route draws to the info card. */
export function LocationPin(props: LocationPinProps): ReactElement {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const unit = useUnit();
  const exit = progress(frame, durationInFrames - T.exit, T.exit, ease.inCubic);
  const route = progress(frame, T.route, 10, ease.inOutCubic);
  const shadow = progress(frame, T.fall, T.land, ease.inCubic);
  return (
    <AbsoluteFill style={{background: props.background}}>
      <div style={{position: 'absolute', left: props.groundX * unit, top: props.groundY * unit, opacity: 1 - exit, transform: `translateY(${exit * 80 * unit}px)`}}>
        <div style={{position: 'absolute', left: -50 * unit, top: -12 * unit, width: 100 * unit, height: 24 * unit, borderRadius: '50%', background: promo.colors.shadow, transform: `scale(${0.3 + 0.7 * shadow})`}} />
        <Ripples color={props.pinColor} />
        <svg width={170 * unit} height={240 * unit} viewBox="0 0 170 240" style={{position: 'absolute', left: 10 * unit, top: -250 * unit, overflow: 'visible'}}>
          <path d="M10 190 C 60 190, 90 120, 150 90" stroke={promo.colors.white} strokeWidth={6} strokeDasharray="2 14" strokeLinecap="round" fill="none" opacity={route} />
        </svg>
        <Pin color={props.pinColor} />
        <Card {...props} />
      </div>
    </AbsoluteFill>
  );
}
