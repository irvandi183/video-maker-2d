import type {CSSProperties, ReactElement, ReactNode} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {boil, stepFrame} from '../../lib/cutout';
import {ease} from '../../lib/easing';
import {progress} from '../../lib/timing';
import {DISPLAY_FONT, displayWeights} from '../../theme/display-font';
import {cutout} from '../../theme/cutout';

const STEP = cutout.step;

/** Design unit: 1 = 1px on a 1080-wide portrait frame. */
export function useU(): number {
  const {width, height} = useVideoConfig();
  return Math.min(width, height) / 1080;
}

/** Current frame held on threes. */
export function useStepped(): number {
  return stepFrame(useCurrentFrame(), STEP);
}

export type Entrance = 'pop' | 'drop' | 'left' | 'right' | 'up';

interface CutProps {
  x: number;
  y: number;
  w?: number;
  h?: number;
  /** Local frame when the piece enters. */
  at: number;
  /** Local frame when it leaves (optional). */
  out?: number;
  seed: string;
  from?: Entrance;
  rotate?: number;
  boilAmount?: number;
  shadow?: boolean;
  z?: number;
  children: ReactNode;
}

function entranceTransform(from: Entrance, t: number): string {
  switch (from) {
    case 'drop':
      return `translateY(${(1 - t) * -900}px)`;
    case 'left':
      return `translateX(${(1 - t) * -1200}px)`;
    case 'right':
      return `translateX(${(1 - t) * 1200}px)`;
    case 'up':
      return `translateY(${(1 - t) * 1000}px)`;
    default:
      return `scale(${Math.max(0, t)})`;
  }
}

/** A paper cutout piece: stepped entrance with overshoot, hand-held boil, hard paper shadow. */
export function Cut({x, y, w, h, at, out, seed, from = 'pop', rotate = 0, boilAmount = 2.5, shadow = true, z, children}: CutProps): ReactElement | null {
  const frame = useCurrentFrame();
  const f = stepFrame(frame, STEP);
  const u = useU();
  if (f < at) {
    return null;
  }
  const t = progress(f, at, 9, ease.outBack);
  const o = out === undefined ? 0 : progress(f, out, 6, ease.inCubic);
  if (o >= 1) {
    return null;
  }
  const b = boil(seed, frame, STEP, boilAmount);
  const style: CSSProperties = {
    position: 'absolute',
    left: x * u,
    top: y * u,
    width: w === undefined ? undefined : w * u,
    height: h === undefined ? undefined : h * u,
    zIndex: z,
    transform: `${entranceTransform(from, t)} translate(${b.x * u}px, ${b.y * u}px) rotate(${rotate + b.rotate}deg) scale(${1 - o})`,
    filter: shadow ? `drop-shadow(${cutout.shadow * 0.5 * u}px ${cutout.shadow * u}px 0 ${cutout.colors.shadow})` : undefined,
  };
  return <div style={style}>{children}</div>;
}

interface StickerProps {
  text: string;
  bg: string;
  color: string;
  size: number;
  rotate?: number;
  icon?: 'check' | 'cross';
}

function Mark({kind, size}: {kind: 'check' | 'cross'; size: number}): ReactElement {
  const bg = kind === 'check' ? cutout.colors.check : cutout.colors.cross;
  const d = kind === 'check' ? 'M6 12.5l4 4 8-9' : 'M7 7l10 10M17 7L7 17';
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{display: 'block', flex: 'none'}}>
      <circle cx={12} cy={12} r={12} fill={bg} />
      <path d={d} stroke={cutout.colors.cream} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

/** Paper strip with display-font Black text (optionally with a ✓/✗ mark). */
export function Sticker({text, bg, color, size, rotate = 0, icon}: StickerProps): ReactElement {
  const u = useU();
  return (
    <div style={{display: 'inline-flex', alignItems: 'center', gap: size * 0.3 * u, padding: `${size * 0.18 * u}px ${size * 0.38 * u}px`, background: bg, color, fontFamily: DISPLAY_FONT, fontWeight: displayWeights.black, fontSize: size * u, lineHeight: 1, letterSpacing: '-0.01em', borderRadius: 6 * u, transform: `rotate(${rotate}deg)`, whiteSpace: 'nowrap'}}>
      {icon ? <Mark kind={icon} size={size * 0.9 * u} /> : null}
      {text}
    </div>
  );
}

/** Animated paper grain, re-seeded every held pose. */
export function Grain({opacity = 0.2}: {opacity?: number}): ReactElement {
  const f = useStepped();
  return (
    <AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'multiply', opacity}}>
      <svg width="100%" height="100%">
        <filter id="cutout-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={f % 97} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#cutout-grain)" />
      </svg>
    </AbsoluteFill>
  );
}

/** Paper background with soft blotches. */
export function PaperBg({color}: {color: string}): ReactElement {
  return <AbsoluteFill style={{background: `radial-gradient(circle at 20% 15%, rgba(255,255,255,0.18), transparent 45%), radial-gradient(circle at 85% 80%, rgba(0,0,0,0.07), transparent 50%), ${color}`}} />;
}

const TORN =
  'M0 40 L60 18 L130 46 L210 12 L290 40 L360 8 L450 38 L530 14 L610 44 L700 10 L780 36 L860 16 L940 42 L1010 12 L1080 34 ' +
  'L1080 1968 L1010 1992 L930 1962 L850 1990 L770 1960 L690 1994 L600 1964 L520 1988 L430 1958 L350 1990 L270 1962 L190 1992 L100 1966 L0 1990 Z';

/** Torn paper sheet that sweeps up across the frame, covering it at local frame `peak`. */
export function PaperSwipe({peak, color, span = 24}: {peak: number; color: string; span?: number}): ReactElement | null {
  const f = useStepped();
  const u = useU();
  const t = (f - (peak - span / 2)) / span;
  if (t <= 0 || t >= 1) {
    return null;
  }
  const y = (1 - t * 2) * 2050;
  return (
    <AbsoluteFill style={{pointerEvents: 'none', zIndex: 50}}>
      <svg width={1080 * u} height={2000 * u} viewBox="0 0 1080 2000" style={{position: 'absolute', left: 0, top: (y - 40) * u, overflow: 'visible', filter: `drop-shadow(0 ${-10 * u}px 0 ${cutout.colors.shadow})`}}>
        <path d={TORN} fill={color} />
      </svg>
    </AbsoluteFill>
  );
}
