import type {ReactElement} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {glintOffset, sway} from '../../../lib/drift';
import {s7} from '../../../theme/s7-cinematic';
import {Motes} from './Motes';

/**
 * S7 background: near-black stage with glowing light ribbons, a 2D stand-in for glossy
 * 3D glass shapes. Each ribbon = wide blurred glow + medium glow + thin bright core, with light glints
 * running along it. The whole field drifts like a slow handheld camera, with gold dust floating in front.
 */
export type LightVariant = 'sweep' | 'edge' | 'low' | 'halo';
export type LightTone = 'gold' | 'ember';

interface Ribbon {
  /** Start, two controls, end (x, y pairs) at rest. */
  pts: [number, number, number, number, number, number, number, number];
  width: number;
  /** Drift amplitude (px) and period (frames). */
  amp: number;
  period: number;
  phase: number;
}

const RIBBONS: Record<LightVariant, Ribbon[]> = {
  sweep: [
    {pts: [-200, 1180, 420, 760, 980, 520, 2100, -120], width: 150, amp: 40, period: 260, phase: 0},
    {pts: [260, 1260, 760, 900, 1300, 640, 2160, 180], width: 90, amp: 55, period: 320, phase: 80},
    {pts: [-260, 860, 300, 620, 760, 300, 1500, -200], width: 60, amp: 30, period: 210, phase: 140},
  ],
  edge: [
    {pts: [1700, -200, 1560, 300, 1900, 700, 1720, 1300], width: 170, amp: 35, period: 280, phase: 0},
    {pts: [1880, -160, 1720, 420, 2040, 760, 1840, 1280], width: 70, amp: 45, period: 240, phase: 60},
    {pts: [140, -200, 40, 380, 200, 760, 60, 1300], width: 40, amp: 25, period: 300, phase: 120},
  ],
  low: [
    {pts: [-240, 1040, 500, 860, 1200, 1020, 2160, 760], width: 160, amp: 30, period: 260, phase: 0},
    {pts: [-200, 1180, 620, 960, 1340, 1100, 2140, 900], width: 60, amp: 40, period: 300, phase: 90},
    {pts: [1300, -200, 1500, 120, 1800, 160, 2120, 60], width: 80, amp: 30, period: 280, phase: 40},
  ],
  halo: [
    {pts: [-200, 760, 500, 420, 1420, 420, 2120, 760], width: 120, amp: 25, period: 300, phase: 0},
    {pts: [-200, 380, 520, 700, 1400, 700, 2120, 340], width: 60, amp: 30, period: 260, phase: 100},
  ],
};

const TONES: Record<LightTone, {glow: string; mid: string; core: string}> = {
  gold: {glow: s7.colors.goldDark, mid: s7.colors.gold, core: s7.colors.goldCore},
  ember: {glow: s7.colors.emberGlow, mid: s7.colors.urgent, core: s7.colors.emberCore},
};

/** Ribbon drift is this much wider and faster than the rest values in RIBBONS (v001 was 1×, too still). */
const DRIFT = {amp: 1.9, speed: 1.6};
/** Slow handheld-style move of the whole field. */
const CAMERA = {scale: 0.045, rotate: 2.2, x: 46, y: 28, period: 480};
/** Glints running along each ribbon: dash `len` + `gap` path units (path = 1000), `speed` path units per frame. */
const GLINT = {len: 80, gap: 720, speed: 4.6};

function ribbonPath(r: Ribbon, t: number): string {
  const period = r.period / DRIFT.speed;
  const amp = r.amp * DRIFT.amp;
  const w = sway(t + r.phase, amp, period);
  const v = sway(t + r.phase, amp * 0.7, period * 1.3, 0.25);
  const lift = sway(t + r.phase * 2, amp * 0.6, period * 1.7);
  const [x0, y0, x1, y1, x2, y2, x3, y3] = r.pts;
  return `M ${x0} ${y0 + lift} C ${x1 + w} ${y1 - v} ${x2 - v} ${y2 + w} ${x3} ${y3 - lift}`;
}

function cameraTransform(t: number): string {
  const s = 1.06 + sway(t, CAMERA.scale, CAMERA.period * 1.4);
  const rot = sway(t, CAMERA.rotate, CAMERA.period * 1.8, 0.1);
  const x = sway(t, CAMERA.x, CAMERA.period);
  const y = sway(t, CAMERA.y, CAMERA.period * 1.2, 0.3);
  return `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${rot.toFixed(3)}deg) scale(${s.toFixed(4)})`;
}

function RibbonGlow({r, i, t, c}: {r: Ribbon; i: number; t: number; c: (typeof TONES)[LightTone]}): ReactElement {
  const d = ribbonPath(r, t);
  const breathe = 0.82 + 0.18 * sway(t, 1, 170 + i * 40, i * 0.3);
  const dir = i % 2 === 0 ? 1 : -1;
  const offset = glintOffset(t, GLINT.speed * (1 + i * 0.22) * dir, GLINT.len + GLINT.gap, i * 310);
  const dash = `${GLINT.len} ${GLINT.gap}`;
  return (
    <g opacity={breathe}>
      <path d={d} stroke={c.glow} strokeWidth={r.width} fill="none" strokeLinecap="round" opacity={0.55} filter="url(#s7-glow-wide)" />
      <path d={d} stroke={c.mid} strokeWidth={r.width * 0.16} fill="none" strokeLinecap="round" opacity={0.55} filter="url(#s7-glow-mid)" />
      <path d={d} stroke={c.core} strokeWidth={2.2} fill="none" strokeLinecap="round" opacity={0.7} />
      <path d={d} pathLength={1000} stroke={c.core} strokeWidth={r.width * 0.2} fill="none" strokeLinecap="round" strokeDasharray={dash} strokeDashoffset={offset} opacity={0.6} filter="url(#s7-glow-mid)" />
      <path d={d} pathLength={1000} stroke={c.core} strokeWidth={3} fill="none" strokeLinecap="round" strokeDasharray={dash} strokeDashoffset={offset} opacity={0.9} />
    </g>
  );
}

export interface LightFieldProps {
  variant?: LightVariant;
  tone?: LightTone;
  /** 0–1 overall brightness of the ribbons. */
  intensity?: number;
  /** Extra defocus (px) when UI sits in front. */
  defocus?: number;
  /** Added to the local frame, so motion runs on unbroken across parts (pass the part's global start). */
  timeOffset?: number;
}

export function LightField({variant = 'sweep', tone = 'gold', intensity = 1, defocus = 0, timeOffset = 0}: LightFieldProps): ReactElement {
  const t = useCurrentFrame() + timeOffset;
  const c = TONES[tone];
  const blur = defocus > 0 ? `blur(${defocus}px)` : undefined;
  return (
    <AbsoluteFill style={{background: s7.colors.bg, overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: cameraTransform(t), opacity: intensity, filter: blur}}>
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          <defs>
            <filter id="s7-glow-wide" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation={46} />
            </filter>
            <filter id="s7-glow-mid" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation={9} />
            </filter>
          </defs>
          {RIBBONS[variant].map((r, i) => (
            <RibbonGlow key={i} r={r} i={i} t={t} c={c} />
          ))}
        </svg>
      </AbsoluteFill>
      <Motes time={t} color={c.core} opacity={0.4 + 0.6 * intensity} defocus={defocus} />
      <AbsoluteFill style={{background: s7.gradients.vignette}} />
    </AbsoluteFill>
  );
}
