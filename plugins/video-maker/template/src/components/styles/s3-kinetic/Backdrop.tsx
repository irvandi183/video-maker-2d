import type {ReactElement} from 'react';
import {AbsoluteFill, random, useCurrentFrame} from 'remotion';
import {ease} from '../../../lib/easing';
import {clamp, progress} from '../../../lib/timing';
import {kinetic, type SceneTone} from '../../../theme/s3-kinetic';
import {DUR} from './motion';

const W = 1080;
const H = 1920;
const RAYS = 18;
const RAY_R = 2400;

interface SunburstProps {
  tone: SceneTone;
  cx?: number;
  cy?: number;
  /** Frame (scene-local) from which the rays fade in; null = visible from the start. */
  fadeInAt?: number | null;
  /** Extra zoom punch 0→1 (1 = scale 1.18 settling back). */
  punch?: number;
}

/** Scene colour block: base fill + rotating sunburst rays + soft centre glow. Bleeds to the edges. */
export function Sunburst({tone, cx = 540, cy = 640, fadeInAt = null, punch = 0}: SunburstProps): ReactElement {
  const frame = useCurrentFrame();
  const rays = fadeInAt === null ? 1 : progress(frame, fadeInAt, 10, ease.outCubic);
  const spin = frame * 0.18;
  const half = Math.PI / RAYS / 2;
  const wedges = Array.from({length: RAYS}, (_, i) => {
    const a = (i / RAYS) * Math.PI * 2;
    const p1 = `${cx + Math.cos(a - half) * RAY_R},${cy + Math.sin(a - half) * RAY_R}`;
    const p2 = `${cx + Math.cos(a + half) * RAY_R},${cy + Math.sin(a + half) * RAY_R}`;
    return <polygon key={i} points={`${cx},${cy} ${p1} ${p2}`} fill={tone.ray} />;
  });
  return (
    <AbsoluteFill style={{background: tone.base}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute', inset: 0, opacity: rays}}>
        <g transform={`rotate(${spin} ${cx} ${cy}) translate(${cx} ${cy}) scale(${1 + 0.18 * punch}) translate(${-cx} ${-cy})`}>{wedges}</g>
      </svg>
      <AbsoluteFill style={{background: `radial-gradient(circle at ${cx}px ${cy}px, ${tone.glow} 0, transparent 46%)`, opacity: 0.85 * rays}} />
      <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 50%, transparent 55%, ${kinetic.colors.shadowSoft} 100%)`}} />
    </AbsoluteFill>
  );
}

interface SceneWhipProps {
  /** Global frame at which the new scene starts (slab fully covers the frame). */
  at: number;
  to: SceneTone;
  accent: string;
}

/** Colour-block whip between scenes: accent stripe + new scene colour sweep right → left. */
export function SceneWhip({at, to, accent}: SceneWhipProps): ReactElement | null {
  const frame = useCurrentFrame();
  const start = at - DUR.sceneWhip;
  if (frame < start || frame >= at) {
    return null;
  }
  const t = progress(frame, start, DUR.sceneWhip, ease.inOutCubic);
  // Leading edge travels from off-screen right to off-screen left (skew adds ~600 px).
  const lead = 1080 + 700 - t * 2500;
  const slab = `${lead + 260},0 ${W + 900},0 ${W + 900},${H} ${lead + 260 - 620},${H}`;
  const stripe = `${lead},0 ${lead + 240},0 ${lead + 240 - 620},${H} ${lead - 620},${H}`;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <polygon points={stripe} fill={accent} />
        <polygon points={slab} fill={to.base} />
      </svg>
      <SpeedLines from={start} duration={DUR.sceneWhip + 2} seed="scene" color={kinetic.colors.speed} />
    </AbsoluteFill>
  );
}

interface SpeedLinesProps {
  from: number;
  duration: number;
  seed: string;
  color: string;
  /** Vertical band the lines live in (px). */
  top?: number;
  bottom?: number;
  count?: number;
}

/** 5–7 horizontal streaks racing right → left during a whip (seeded, no Math.random). */
export function SpeedLines({from, duration, seed, color, top = 260, bottom = 1120, count = 6}: SpeedLinesProps): ReactElement | null {
  const frame = useCurrentFrame();
  if (frame < from || frame > from + duration) {
    return null;
  }
  const t = clamp((frame - from) / duration);
  const lines = Array.from({length: count}, (_, i) => {
    const y = top + random(`${seed}-y-${i}`) * (bottom - top);
    const len = 260 + random(`${seed}-l-${i}`) * 420;
    const lag = random(`${seed}-d-${i}`) * 0.35;
    const x = W + 200 - clamp((t - lag) / (1 - lag)) * (W + 900);
    const h = 8 + random(`${seed}-h-${i}`) * 10;
    return <rect key={i} x={x} y={y} width={len} height={h} rx={h / 2} fill={color} opacity={Math.sin(Math.PI * t)} />;
  });
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      {lines}
    </svg>
  );
}

interface ImpactProps {
  at: number;
  cx: number;
  cy: number;
  color: string;
}

/** Slam impact: expanding ring + quick white flash (decoration only, no info). */
export function Impact({at, cx, cy, color}: ImpactProps): ReactElement | null {
  const frame = useCurrentFrame();
  const local = frame - at;
  if (local < 0 || local > 16) {
    return null;
  }
  const t = ease.outCubic(local / 16);
  const flash = 1 - clamp(local / 5);
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <AbsoluteFill style={{background: kinetic.colors.flash, opacity: 0.55 * flash}} />
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <circle cx={cx} cy={cy} r={120 + t * 720} fill="none" stroke={color} strokeWidth={36 * (1 - t) + 2} opacity={1 - t} />
        <circle cx={cx} cy={cy} r={60 + t * 460} fill="none" stroke={color} strokeWidth={14 * (1 - t) + 1} opacity={0.8 * (1 - t)} />
      </svg>
    </AbsoluteFill>
  );
}
