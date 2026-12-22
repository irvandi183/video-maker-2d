import type {ReactElement} from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Icon, type IconName} from '../../components/promo/icons';
import {Sheen, useUnit} from '../../components/promo/primitives';
import {countUp} from '../../lib/counter';
import {ease} from '../../lib/easing';
import type {VideoFormat} from '../../lib/formats';
import {sheenPosition} from '../../lib/motion-fx';
import {progress} from '../../lib/timing';
import {DISPLAY_FONT, displayWeights} from '../../theme/display-font';
import {promo} from '../../theme/promo';

export type Spec = {
  icon: IconName;
  value: number;
  /** Unit after the number, e.g. "m²"; empty for counts. */
  suffix: string;
  label: string;
};

export type SpecChipsProps = {
  title: string;
  specs: Spec[];
  brandColor: string;
  ringColor: string;
  /** Top of the block in design px. */
  top: number;
  format: VideoFormat;
  durationSec: number;
  background: string;
};

const T = {title: 0, first: 8, step: 4, ring: 16, icon: 12, count: 14, exit: 10} as const;
const CHIP = 210;

function Chip({spec, index, brandColor, ringColor}: {spec: Spec; index: number; brandColor: string; ringColor: string}): ReactElement {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const unit = useUnit();
  const start = T.first + index * T.step;
  const pop = spring({frame: frame - start, fps, config: {damping: 9, stiffness: 200}});
  const ring = progress(frame, start + 2, T.ring, ease.outCubic);
  const exit = progress(frame, durationInFrames - T.exit - index * 2, T.exit, ease.inCubic);
  const r = 46;
  return (
    <div style={{position: 'relative', width: CHIP * unit, transform: `scale(${pop * (1 - exit)}) translateY(${(1 - pop) * 60 * unit}px)`}}>
      <div style={{position: 'relative', width: CHIP * unit, height: CHIP * unit, borderRadius: '50%', background: promo.colors.white, boxShadow: promo.shadowSoft, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
        <svg viewBox="0 0 100 100" style={{position: 'absolute', inset: -10 * unit, width: (CHIP + 20) * unit, height: (CHIP + 20) * unit, transform: 'rotate(-90deg)'}}>
          <circle cx={50} cy={50} r={r} fill="none" stroke={ringColor} strokeWidth={4} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ring} />
        </svg>
        <Icon name={spec.icon} size={58 * unit} color={brandColor} strokeWidth={2.2} draw={progress(frame, start + 4, T.icon, ease.outCubic)} />
        <div style={{fontFamily: DISPLAY_FONT, fontWeight: displayWeights.black, fontSize: 70 * unit, lineHeight: 1, color: promo.colors.ink, marginTop: 4 * unit, fontVariantNumeric: 'tabular-nums'}}>
          {countUp(0, spec.value, progress(frame, start + 4, T.count, ease.outCubic))}
          <span style={{fontSize: 30 * unit}}>{spec.suffix}</span>
        </div>
      </div>
      <div style={{marginTop: 14 * unit, textAlign: 'center', fontFamily: DISPLAY_FONT, fontWeight: displayWeights.extrabold, fontSize: 26 * unit, letterSpacing: '0.08em', color: promo.colors.white, textTransform: 'uppercase', textShadow: `0 ${2 * unit}px ${8 * unit}px ${promo.colors.shadow}`}}>
        {spec.label}
      </div>
    </div>
  );
}

/** #12 Spec chips: title pill wipes in, chips pop in sequence with ring, icon draw-on and count-up. */
export function SpecChips(props: SpecChipsProps): ReactElement {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const unit = useUnit();
  const wipe = progress(frame, T.title, 10, ease.outCubic) - progress(frame, durationInFrames - T.exit, T.exit, ease.inCubic);
  return (
    <AbsoluteFill style={{background: props.background}}>
      <div style={{position: 'absolute', top: props.top * unit, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
        <div style={{position: 'relative', overflow: 'hidden', padding: `${14 * unit}px ${44 * unit}px`, borderRadius: promo.radius.pill, background: props.brandColor, color: promo.colors.white, fontFamily: DISPLAY_FONT, fontWeight: displayWeights.extrabold, fontSize: 42 * unit, boxShadow: promo.shadowSoft, clipPath: `inset(0 ${(1 - Math.max(0, wipe)) * 50}% round ${60 * unit}px)`}}>
          {props.title}
          <Sheen position={sheenPosition(frame, T.title + 10, 14)} />
        </div>
        <div style={{display: 'flex', gap: 34 * unit, marginTop: 40 * unit}}>
          {props.specs.slice(0, 4).map((spec, i) => (
            <Chip key={`${spec.label}-${i}`} spec={spec} index={i} brandColor={props.brandColor} ringColor={props.ringColor} />
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
}
