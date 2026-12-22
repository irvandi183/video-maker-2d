import type {ReactElement} from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {OutlinedText, useUnit} from '../../components/promo/primitives';
import {ease} from '../../lib/easing';
import type {VideoFormat} from '../../lib/formats';
import {shake} from '../../lib/motion-fx';
import {progress} from '../../lib/timing';
import {DISPLAY_FONT, displayWeights} from '../../theme/display-font';
import {promo} from '../../theme/promo';

export type QuestionHookProps = {
  line1: string;
  connector: string;
  line2: string;
  /** Urgency note under the question; empty hides it. */
  note: string;
  lineColor: string;
  highlight: string;
  connectorColor: string;
  /** Dark gradient behind the text for busy footage. */
  scrim: boolean;
  top: number;
  format: VideoFormat;
  durationSec: number;
  background: string;
};

const T = {line1: 2, connector: 12, line2: 17, shake: 21, underline: 26, note: 32, exit: 10} as const;

/** Hand-drawn marker stroke that draws itself under the second line. */
function Underline({color, draw}: {color: string; draw: number}): ReactElement {
  const unit = useUnit();
  return (
    <svg width={760 * unit} height={50 * unit} viewBox="0 0 760 50" style={{display: 'block', margin: '0 auto', overflow: 'visible'}}>
      <path d="M10 34 C 180 12, 420 8, 750 22" stroke={color} strokeWidth={14} strokeLinecap="round" fill="none" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} />
    </svg>
  );
}

/** #04 Question hook: line 1 slides, "atau" pill pops, line 2 slams with a shake, note sticks on. */
export function QuestionHook(props: QuestionHookProps): ReactElement {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const unit = useUnit();
  const exit = progress(frame, durationInFrames - T.exit, T.exit, ease.inCubic);
  const l1 = spring({frame: frame - T.line1, fps, config: {damping: 14, stiffness: 170}});
  const pill = spring({frame: frame - T.connector, fps, config: {damping: 8, stiffness: 220}});
  const slam = progress(frame, T.line2, 5, ease.outCubic);
  const note = spring({frame: frame - T.note, fps, config: {damping: 9, stiffness: 200}});
  const jolt = shake(frame, T.shake, 8, 14 * unit);
  const scrim = props.scrim ? progress(frame, 0, 8) * (1 - exit) : 0;

  return (
    <AbsoluteFill style={{background: props.background}}>
      <AbsoluteFill style={{background: `linear-gradient(${promo.colors.navyScrim}, ${promo.colors.navyScrim} 30%, transparent 62%)`, opacity: scrim}} />
      <div style={{position: 'absolute', top: props.top * unit, left: 0, right: 0, textAlign: 'center', transform: `translate(${jolt.x}px, ${jolt.y}px) translateX(${exit * -120}%)`}}>
        <div style={{display: 'inline-block', transform: `translateX(${(1 - l1) * -120}%) skewX(${(1 - l1) * 18}deg)`}}>
          <OutlinedText size={150} color={props.lineColor} outline={promo.colors.ink} outlineRatio={0.05}>{props.line1}</OutlinedText>
        </div>
        <div style={{margin: `${10 * unit}px auto`, width: 'max-content', padding: `${8 * unit}px ${34 * unit}px`, borderRadius: promo.radius.pill, background: props.connectorColor, color: promo.colors.white, fontFamily: DISPLAY_FONT, fontWeight: displayWeights.extrabold, fontSize: 48 * unit, transform: `scale(${pill}) rotate(${(1 - pill) * 30 - 4}deg)`}}>
          {props.connector}
        </div>
        <div style={{display: 'inline-block', opacity: slam, transform: `scale(${1.9 - 0.9 * slam})`}}>
          <OutlinedText size={128} color={props.highlight} outline={promo.colors.ink} outlineRatio={0.05}>{props.line2}</OutlinedText>
        </div>
        <Underline color={props.highlight} draw={progress(frame, T.underline, 10, ease.outCubic)} />
        {props.note ? (
          <div style={{margin: `${26 * unit}px auto 0`, width: 'max-content', padding: `${14 * unit}px ${30 * unit}px`, background: promo.colors.white, color: props.connectorColor, fontFamily: DISPLAY_FONT, fontWeight: displayWeights.black, fontSize: 46 * unit, borderRadius: 10 * unit, boxShadow: promo.shadow, transform: `scale(${note}) rotate(${-3 + (1 - note) * -20}deg)`}}>
            {props.note}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
}
