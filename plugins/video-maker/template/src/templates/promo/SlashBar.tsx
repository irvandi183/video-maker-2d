import type {ReactElement} from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Sheen, useUnit} from '../../components/promo/primitives';
import {ease} from '../../lib/easing';
import type {VideoFormat} from '../../lib/formats';
import {sheenPosition} from '../../lib/motion-fx';
import {progress} from '../../lib/timing';
import {DISPLAY_FONT, displayWeights} from '../../theme/display-font';
import {promo} from '../../theme/promo';

export type SlashBarProps = {
  title: string;
  detail: string;
  /** Pill at the end of the bars, e.g. "DP 0%"; empty hides it. */
  badge: string;
  barColor: string;
  slashColor: string;
  badgeColor: string;
  /** Top of the block in design px. */
  top: number;
  format: VideoFormat;
  durationSec: number;
  background: string;
};

const T = {slash: 0, bar1: 4, bar2: 9, text1: 8, text2: 13, speed: 2, sheen: 26, badge: 20, exit: 12} as const;
const SKEW = 'polygon(4% 0, 100% 0, 96% 100%, 0 100%)';

/** Wipe in from the left on entry; wipe out to the right on exit. */
function wipeInset(enter: number, leave: number): string {
  return `inset(0 ${(1 - enter) * 100}% 0 ${leave * 100}%)`;
}

function SpeedLines({color}: {color: string}): ReactElement {
  const frame = useCurrentFrame();
  const unit = useUnit();
  return (
    <>
      {[0, 1, 2].map((i) => {
        const t = progress(frame, T.speed + i * 2, 10, ease.outCubic);
        const visible = t > 0 && t < 1;
        return <div key={i} style={{position: 'absolute', left: (-40 + t * 520) * unit, top: (14 + i * 46) * unit, width: (260 - i * 50) * unit, height: 6 * unit, borderRadius: 6 * unit, background: color, opacity: visible ? 1 - t : 0}} />;
      })}
    </>
  );
}

interface BarProps {
  text: string;
  textDelay: number;
  exitAt: number;
  size: number;
  weight: number;
  bg: string;
  fg: string;
  sheenAt?: number;
}

function Bar({text, textDelay, exitAt, size, weight, bg, fg, sheenAt}: BarProps): ReactElement {
  const frame = useCurrentFrame();
  const unit = useUnit();
  const leave = progress(frame, exitAt, 10, ease.inCubic);
  const slide = progress(frame, textDelay, 12, ease.outCubic);
  return (
    <div style={{position: 'relative', width: 'max-content', overflow: 'hidden', padding: `${16 * unit}px ${64 * unit}px ${16 * unit}px ${40 * unit}px`, background: bg, clipPath: SKEW}}>
      <div style={{position: 'relative', fontFamily: DISPLAY_FONT, fontWeight: weight, fontSize: size * unit, color: fg, whiteSpace: 'nowrap', transform: `translateX(${(1 - slide) * -60 * unit + leave * 80 * unit}px)`, opacity: slide * (1 - leave)}}>
        {text}
      </div>
      {sheenAt === undefined ? null : <Sheen position={sheenPosition(frame, sheenAt, 14)} />}
    </div>
  );
}

/** #14 Slash bar lower third: slash pops, bars wipe in skewed, text slides in, badge pops. */
export function SlashBar(props: SlashBarProps): ReactElement {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const unit = useUnit();
  const exitAt = durationInFrames - T.exit;
  const slash = spring({frame: frame - T.slash, fps, config: {damping: 10, stiffness: 220}});
  const slashOut = progress(frame, exitAt + 4, 8, ease.inCubic);
  const enter1 = progress(frame, T.bar1, 10, ease.outCubic);
  const enter2 = progress(frame, T.bar2, 10, ease.outCubic);
  const leave = progress(frame, exitAt, 10, ease.inCubic);
  const badge = spring({frame: frame - T.badge, fps, config: {damping: 8, stiffness: 220}});
  const badgeOut = progress(frame, exitAt - 2, 8, ease.inCubic);

  return (
    <AbsoluteFill style={{background: props.background}}>
      <div style={{position: 'absolute', left: 70 * unit, top: props.top * unit, display: 'flex', alignItems: 'stretch', gap: 14 * unit}}>
        <div style={{width: 30 * unit, background: props.slashColor, clipPath: 'polygon(45% 0, 100% 0, 55% 100%, 0 100%)', transformOrigin: '50% 100%', transform: `scaleY(${slash * (1 - slashOut)})`}} />
        <div style={{position: 'relative'}}>
          <SpeedLines color={props.slashColor} />
          <div style={{clipPath: wipeInset(enter1, leave)}}>
            <Bar text={props.title} textDelay={T.text1} exitAt={exitAt} size={64} weight={displayWeights.black} bg={props.barColor} fg={promo.colors.white} sheenAt={T.sheen} />
          </div>
          <div style={{marginTop: 10 * unit, marginLeft: 28 * unit, clipPath: wipeInset(enter2, leave)}}>
            <Bar text={props.detail} textDelay={T.text2} exitAt={exitAt} size={42} weight={displayWeights.bold} bg={promo.colors.white} fg={promo.colors.ink} />
          </div>
          {props.badge ? (
            <div style={{position: 'absolute', left: '100%', marginLeft: 24 * unit, top: -42 * unit, padding: `${12 * unit}px ${28 * unit}px`, borderRadius: promo.radius.pill, background: props.badgeColor, border: `${6 * unit}px solid ${promo.colors.white}`, color: promo.colors.white, fontFamily: DISPLAY_FONT, fontWeight: displayWeights.black, fontSize: 44 * unit, whiteSpace: 'nowrap', boxShadow: promo.shadowSoft, transform: `scale(${badge * (1 - badgeOut)}) rotate(${-8 + (1 - badge) * 60}deg)`}}>
              {props.badge}
            </div>
          ) : null}
        </div>
      </div>
    </AbsoluteFill>
  );
}
