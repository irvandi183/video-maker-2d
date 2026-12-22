import type {ReactElement} from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {MediaFill, useUnit} from '../../components/promo/primitives';
import {ease} from '../../lib/easing';
import type {VideoFormat} from '../../lib/formats';
import {stackedPanels, type Rect} from '../../lib/promo-layout';
import {progress} from '../../lib/timing';
import {DISPLAY_FONT, displayWeights} from '../../theme/display-font';
import {promo} from '../../theme/promo';
import type {MediaItem} from './layout-types';

export type TriPanelProps = {
  kicker: string;
  title: string;
  panels: MediaItem[];
  footer: string;
  accent: string;
  format: VideoFormat;
  durationSec: number;
  /** Page colour behind the panels (layouts are opaque). */
  background: string;
};

const T = {header: 0, first: 6, step: 5, chip: 10} as const;

function Panel({item, rect, index}: {item: MediaItem; rect: Rect; index: number}): ReactElement {
  const frame = useCurrentFrame();
  const {fps, durationInFrames, width} = useVideoConfig();
  const unit = useUnit();
  const start = T.first + index * T.step;
  const slide = spring({frame: frame - start, fps, config: {damping: 15, stiffness: 120}});
  const chip = spring({frame: frame - start - T.chip, fps, config: {damping: 10, stiffness: 200}});
  const side = index % 2 === 0 ? -1 : 1;
  const zoom = 1.12 - 0.12 * progress(frame, start, durationInFrames - start);
  return (
    <div style={{position: 'absolute', left: rect.x, top: rect.y, width: rect.width, height: rect.height, borderRadius: promo.radius.panel * unit, overflow: 'hidden', boxShadow: promo.shadow, transform: `translateX(${(1 - slide) * side * width * 1.1}px) rotate(${(1 - slide) * side * 4}deg)`}}>
      <MediaFill src={item.src} label={item.label} tone={index} zoom={zoom} trimStartSec={item.trimStartSec} />
      <div style={{position: 'absolute', left: 28 * unit, bottom: 28 * unit, display: 'flex', alignItems: 'center', gap: 12 * unit, transform: `scale(${chip})`, transformOrigin: '0 100%'}}>
        <span style={{padding: `${10 * unit}px ${26 * unit}px`, borderRadius: promo.radius.pill, background: promo.colors.white, color: promo.colors.ink, fontFamily: DISPLAY_FONT, fontWeight: displayWeights.extrabold, fontSize: 38 * unit, boxShadow: promo.shadowSoft}}>
          {item.label}
        </span>
      </div>
      <div style={{position: 'absolute', right: 30 * unit, top: 18 * unit, fontFamily: DISPLAY_FONT, fontWeight: displayWeights.black, fontSize: 96 * unit, color: promo.colors.white, opacity: 0.75 * chip, textShadow: `0 ${4 * unit}px ${16 * unit}px ${promo.colors.shadow}`}}>
        {String(index + 1).padStart(2, '0')}
      </div>
    </div>
  );
}

/** #16 Three stacked footage panels (top / middle / bottom) with numbered room labels. */
export function TriPanel(props: TriPanelProps): ReactElement {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const unit = useUnit();
  const head = progress(frame, T.header, 12, ease.outCubic);
  const rects = stackedPanels(width, height, 3, {header: 200 * unit, footer: 150 * unit, margin: 24 * unit, gap: 16 * unit});
  return (
    <AbsoluteFill style={{background: props.background}}>
      <div style={{position: 'absolute', top: 52 * unit, left: 40 * unit, fontFamily: DISPLAY_FONT, opacity: head, transform: `translateY(${(1 - head) * -40 * unit}px)`}}>
        <div style={{fontWeight: displayWeights.extrabold, fontSize: 32 * unit, letterSpacing: '0.14em', color: props.accent, textTransform: 'uppercase'}}>{props.kicker}</div>
        <div style={{fontWeight: displayWeights.black, fontSize: 84 * unit, lineHeight: 1, color: promo.colors.white}}>{props.title}</div>
      </div>
      {rects.map((rect, i) => (
        <Panel key={i} item={props.panels[i] ?? {label: `Ruang ${i + 1}`}} rect={rect} index={i} />
      ))}
      <div style={{position: 'absolute', bottom: 54 * unit, left: 0, right: 0, textAlign: 'center', fontFamily: DISPLAY_FONT, fontWeight: displayWeights.medium, fontSize: 34 * unit, letterSpacing: '0.06em', color: promo.colors.white, opacity: 0.75 * head}}>
        {props.footer}
      </div>
    </AbsoluteFill>
  );
}
