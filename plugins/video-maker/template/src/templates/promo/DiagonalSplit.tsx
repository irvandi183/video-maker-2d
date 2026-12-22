import type {CSSProperties, ReactElement} from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {MediaFill, OutlinedText, useUnit} from '../../components/promo/primitives';
import type {VideoFormat} from '../../lib/formats';
import {diagonalClip} from '../../lib/promo-layout';
import {progress} from '../../lib/timing';
import {DISPLAY_FONT, displayWeights} from '../../theme/display-font';
import {promo} from '../../theme/promo';
import type {MediaItem} from './layout-types';

export type DiagonalSplitProps = {
  left: MediaItem;
  right: MediaItem;
  /** Optional headline at the top; empty hides it. */
  title: string;
  /** Centre badge on the divider, e.g. "VS"; empty hides it. */
  badge: string;
  /** Divider position at the top / bottom edge, in % of width. */
  topPct: number;
  bottomPct: number;
  accent: string;
  format: VideoFormat;
  durationSec: number;
  background: string;
};

const T = {reveal: 6, title: 0, leftLabel: 18, rightLabel: 22, badge: 24} as const;

function Label({text, delay, style}: {text: string; delay: number; style: CSSProperties}): ReactElement {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const unit = useUnit();
  const s = spring({frame: frame - delay, fps, config: {damping: 10, stiffness: 200}});
  return (
    <div style={{position: 'absolute', padding: `${12 * unit}px ${30 * unit}px`, borderRadius: promo.radius.pill, background: promo.colors.white, color: promo.colors.ink, fontFamily: DISPLAY_FONT, fontWeight: displayWeights.extrabold, fontSize: 42 * unit, boxShadow: promo.shadowSoft, transform: `scale(${s})`, ...style}}>
      {text}
    </div>
  );
}

/** #17 Diagonal split: two shots, a white divider sweeps in from the right, labels + VS badge pop. */
export function DiagonalSplit(props: DiagonalSplitProps): ReactElement {
  const frame = useCurrentFrame();
  const {fps, width, height, durationInFrames} = useVideoConfig();
  const unit = useUnit();
  const reveal = spring({frame: frame - T.reveal, fps, config: {damping: 16, stiffness: 110}});
  const badge = spring({frame: frame - T.badge, fps, config: {damping: 8, stiffness: 220}});
  const zoom = 1.1 - 0.1 * progress(frame, 0, durationInFrames);
  const x1 = (100 - (100 - props.topPct) * reveal) / 100 * width;
  const x2 = (100 - (100 - props.bottomPct) * reveal) / 100 * width;
  const title = progress(frame, T.title, 10);
  return (
    <AbsoluteFill style={{background: props.background}}>
      <MediaFill src={props.left.src} label={props.left.label} tone={4} zoom={zoom} trimStartSec={props.left.trimStartSec} />
      <AbsoluteFill style={{clipPath: diagonalClip(props.topPct, props.bottomPct, reveal)}}>
        <MediaFill src={props.right.src} label={props.right.label} tone={3} zoom={zoom} trimStartSec={props.right.trimStartSec} />
      </AbsoluteFill>
      <svg width={width} height={height} style={{position: 'absolute', inset: 0}}>
        <line x1={x1} y1={-10} x2={x2} y2={height + 10} stroke={promo.colors.white} strokeWidth={12 * unit} />
      </svg>
      {props.title ? (
        <div style={{position: 'absolute', top: 160 * unit, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: title, transform: `translateY(${(1 - title) * -40 * unit}px)`}}>
          <OutlinedText size={104} color={promo.colors.white} outline={promo.colors.ink} outlineRatio={0.05}>{props.title}</OutlinedText>
        </div>
      ) : null}
      <Label text={props.left.label} delay={T.leftLabel} style={{left: 50 * unit, bottom: 260 * unit, transformOrigin: '0 100%'}} />
      <Label text={props.right.label} delay={T.rightLabel} style={{right: 50 * unit, top: 420 * unit, transformOrigin: '100% 0'}} />
      {props.badge ? (
        <div style={{position: 'absolute', left: (x1 + x2) / 2 - 90 * unit, top: height / 2 - 90 * unit, width: 180 * unit, height: 180 * unit, borderRadius: '50%', background: props.accent, border: `${10 * unit}px solid ${promo.colors.white}`, display: 'grid', placeItems: 'center', fontFamily: DISPLAY_FONT, fontWeight: displayWeights.black, fontSize: 70 * unit, color: promo.colors.ink, boxShadow: promo.shadow, transform: `scale(${badge}) rotate(${(1 - badge) * -180}deg)`}}>
          {props.badge}
        </div>
      ) : null}
    </AbsoluteFill>
  );
}
