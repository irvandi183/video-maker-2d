import type {CSSProperties, ReactElement, ReactNode} from 'react';
import {interpolateColors, useCurrentFrame} from 'remotion';
import type {ScreenPoint} from '../../../lib/anchors';
import {currentWordIndex, type CaptionChunk} from '../../../lib/caption-chunks';
import {ease} from '../../../lib/easing';
import {clamp, mix} from '../../../lib/timing';
import {CANVAS_9X16, TEXT_CENTER_X} from '../../../lib/safe-zone';
import {miniature as t} from '../../../theme/s8-miniature';

const OUT_FRAMES = 7;

export interface Span {
  /** First frame on screen. */
  from: number;
  /** First frame it is gone. */
  to: number;
}

/** 0→1 while entering, 0→1 again while leaving. */
function useLife({from, to}: Span, inFrames: number): {frame: number; enter: number; exit: number; visible: boolean} {
  const frame = useCurrentFrame();
  return {
    frame,
    enter: clamp((frame - from) / inFrames),
    exit: ease.inOutCubic(clamp((frame - (to - OUT_FRAMES)) / OUT_FRAMES)),
    visible: frame >= from && frame < to,
  };
}

const heavy: CSSProperties = {fontWeight: t.font.weight.black, letterSpacing: '-0.015em', lineHeight: 1, whiteSpace: 'nowrap'};
const centred: CSSProperties = {position: 'absolute', left: 0, width: '100%', textAlign: 'center', fontFamily: t.font.family};

/** Room below the baseline for g, p and y, so the mask does not cut them (px, enough for the largest title). */
const DESCENDER = 28;

/** One text line that slides up from behind its own baseline. */
function Reveal({enter, delay = 0, children, style}: {enter: number; delay?: number; children: ReactNode; style?: CSSProperties}): ReactElement {
  const p = ease.outCubic(clamp((enter - delay) / (1 - delay)));
  return (
    <div style={{overflow: 'hidden', paddingBottom: DESCENDER, marginBottom: -DESCENDER}}>
      <div style={{transform: `translateY(${(1 - p) * 150}%)`, ...style}}>{children}</div>
    </div>
  );
}

interface HeadlineProps extends Span {
  kicker: string;
  title: string;
  y: number;
  /** Already on screen at `from`: use it for the opening, which is also the cover. */
  still?: boolean;
}

export function Headline({kicker, title, y, still = false, ...span}: HeadlineProps): ReactElement | null {
  const {enter, exit, visible} = useLife(span, 13);
  if (!visible) {
    return null;
  }
  const shown = still ? 1 : enter;
  return (
    <div style={{...centred, top: y, opacity: 1 - exit, transform: `translateY(${-24 * exit}px) scale(${still ? 1.03 - 0.03 * ease.outCubic(enter) : 1})`, transformOrigin: 'center top'}}>
      <Reveal enter={shown} style={{fontWeight: t.font.weight.extrabold, fontSize: t.size.kicker, color: t.colors.inkSoft}}>{kicker}</Reveal>
      <Reveal enter={shown} delay={0.15} style={{...heavy, fontSize: t.size.title, color: t.colors.ink, marginTop: 8}}>{title}</Reveal>
    </div>
  );
}

interface StepTitleProps extends Span {
  n: number;
  title: string;
  sub: string;
  y: number;
  /** Frame at which the sky is dark enough for white text. */
  nightFrom?: number;
}

/** Numbered heading for the part that is being added. */
export function StepTitle({n, title, sub, y, nightFrom = Number.POSITIVE_INFINITY, ...span}: StepTitleProps): ReactElement | null {
  const {frame, enter, exit, visible} = useLife(span, 13);
  if (!visible) {
    return null;
  }
  const dark = clamp((frame - nightFrom) / 5);
  const disc = 120;
  return (
    <div style={{...centred, top: y, textAlign: 'left', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 26, opacity: 1 - exit, transform: `translateY(${-24 * exit}px)`}}>
      <div style={{...heavy, width: disc, height: disc, borderRadius: disc, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', background: t.colors.accent, color: t.colors.paper, fontSize: disc * 0.6, transform: `scale(${ease.outBackSoft(enter)})`}}>{n}</div>
      <div>
        <Reveal enter={enter} delay={0.15} style={{...heavy, fontSize: t.size.step, color: interpolateColors(dark, [0, 1], [t.colors.ink, t.colors.paper])}}>{title}</Reveal>
        <Reveal enter={enter} delay={0.32} style={{fontWeight: t.font.weight.bold, fontSize: t.size.sub, color: interpolateColors(dark, [0, 1], [t.colors.inkSoft, t.colors.gold]), marginTop: 8}}>{sub}</Reveal>
      </div>
    </div>
  );
}

export const CARD_HEIGHT = 108;

interface CalloutCardProps extends Span {
  title: string;
  sub: string;
  x: number;
  y: number;
  width: number;
  /** Side of the card the leader line leaves from. */
  side: 'left' | 'right' | 'top' | 'bottom';
  /** Screen position of the object on a frame, see `anchorAt()`. */
  target: (frame: number) => ScreenPoint;
}

function leaderPoints({x, y, width, side}: Pick<CalloutCardProps, 'x' | 'y' | 'width' | 'side'>, target: ScreenPoint): ScreenPoint[] {
  const along = clamp(target.x, x + 40, x + width - 40);
  const start = {
    left: {x, y: y + CARD_HEIGHT / 2},
    right: {x: x + width, y: y + CARD_HEIGHT / 2},
    top: {x: along, y},
    bottom: {x: along, y: y + CARD_HEIGHT},
  }[side];
  const elbow = side === 'top' || side === 'bottom' ? {x: start.x, y: mix(target.y, start.y, 0.45)} : {x: mix(target.x, start.x, 0.45), y: start.y};
  return [target, elbow, start];
}

/** Card with a leader line that follows a 3D point. Start it once the object has landed. */
export function CalloutCard({title, sub, x, y, width, side, target, ...span}: CalloutCardProps): ReactElement | null {
  const {frame, enter, exit, visible} = useLife(span, 16);
  if (!visible) {
    return null;
  }
  const points = leaderPoints({x, y, width, side}, target(frame));
  const [dot, , start] = points as [ScreenPoint, ScreenPoint, ScreenPoint];
  const path = points.map((p) => `${p.x},${p.y}`).join(' ');
  const line = ease.outCubic(clamp((frame - span.from) / 9));
  const pulse = 1 + 0.35 * Math.sin((frame - span.from) * 0.22) ** 2;
  return (
    <div style={{opacity: 1 - exit}}>
      <svg width={CANVAS_9X16.width} height={CANVAS_9X16.height} style={{position: 'absolute', inset: 0}}>
        {[{stroke: t.colors.paper, w: 9}, {stroke: t.colors.accent, w: 4}].map((l) => (
          <polyline key={l.w} points={path} fill="none" stroke={l.stroke} strokeWidth={l.w} strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - line} />
        ))}
        <circle cx={dot.x} cy={dot.y} r={20 * pulse} fill={t.colors.accent} opacity={0.22 * line} />
        <circle cx={dot.x} cy={dot.y} r={10 * line} fill={t.colors.accent} stroke={t.colors.paper} strokeWidth={4 * line} />
      </svg>
      <div style={{position: 'absolute', left: x, top: y, width, height: CARD_HEIGHT, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', borderRadius: 26, background: t.colors.paper, boxShadow: t.colors.shadow, fontFamily: t.font.family, whiteSpace: 'nowrap', transformOrigin: `${start.x - x}px ${start.y - y}px`, transform: `scale(${ease.outBackSoft(clamp((enter - 0.3) / 0.7))})`}}>
        <div style={{fontWeight: t.font.weight.extrabold, fontSize: t.size.card, lineHeight: 1.1, color: t.colors.ink}}>{title}</div>
        <div style={{fontWeight: t.font.weight.bold, fontSize: t.size.cardSub, lineHeight: 1.15, color: t.colors.accent}}>{sub}</div>
      </div>
    </div>
  );
}

/** Word-by-word captions on a dark plate, centred on the frame. */
export function MiniatureCaptions({chunks, y}: {chunks: readonly CaptionChunk[]; y: number}): ReactElement | null {
  const frame = useCurrentFrame();
  const chunk = chunks.find((c) => frame >= c.from && frame < c.to);
  if (!chunk) {
    return null;
  }
  const current = currentWordIndex(chunk, frame);
  const pop = 0.94 + 0.06 * ease.outCubic(clamp((frame - chunk.from) / 5));
  return (
    <div style={{position: 'absolute', left: TEXT_CENTER_X, top: y, transform: `translate(-50%, -50%) scale(${pop})`, display: 'flex', gap: 14, padding: '12px 32px', borderRadius: 24, background: t.colors.ink, boxShadow: t.colors.shadow, fontFamily: t.font.family, fontWeight: t.font.weight.extrabold, fontSize: t.size.caption, lineHeight: 1.1, whiteSpace: 'nowrap'}}>
      {chunk.words.map((w, i) => (
        <span key={`${w.from}-${w.word}`} style={{color: i === current ? t.colors.gold : t.colors.paper}}>{w.word}</span>
      ))}
    </div>
  );
}

/** Call to action for the last seconds. */
export function EndButton({label, from, y}: {label: string; from: number; y: number}): ReactElement | null {
  const frame = useCurrentFrame();
  if (frame < from) {
    return null;
  }
  const scale = ease.outBackSoft(clamp((frame - from) / 13)) * (1 + 0.025 * Math.sin(Math.max(0, frame - from - 13) * 0.21) ** 2);
  return (
    <div style={{...heavy, position: 'absolute', left: TEXT_CENTER_X, top: y, transform: `translate(-50%, -50%) scale(${scale})`, fontFamily: t.font.family, fontSize: t.size.button, color: t.colors.paper, background: t.colors.accent, borderRadius: 60, padding: '30px 48px', boxShadow: t.colors.shadow}}>{label}</div>
  );
}
