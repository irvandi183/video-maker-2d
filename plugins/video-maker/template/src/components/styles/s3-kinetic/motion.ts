import type {CSSProperties} from 'react';
import {ease} from '../../../lib/easing';
import {landingSquash} from '../../../lib/motion-fx';
import {clamp, mix, progress} from '../../../lib/timing';

/** Motion constants for the kinetic style (frames @30 fps). */
export const DUR = {
  slam: 9,
  pop: 8,
  whipIn: 7,
  whipOut: 5,
  move: 12,
  squash: 10,
  sceneWhip: 6,
} as const;

/** Horizontal travel of a whip (px) — enough to leave a 1080-wide frame. */
const WHIP_DISTANCE = 1300;
const WHIP_BLUR = 16;

export interface SlamPose {
  scaleX: number;
  scaleY: number;
  opacity: number;
  blur: number;
}

/**
 * Slam on the beat: grows 0.4 → ≈1.05 (outBack) → 1 in {@link DUR.slam} frames, then a short squash.
 * Peak width ≈ 1.06× rest size, so layouts keep 7% margin for it.
 */
export function slamPose(frame: number, at: number): SlamPose {
  const t = progress(frame, at, DUR.slam, ease.outBack);
  const base = mix(0.4, 1, t);
  const squash = landingSquash(frame - (at + DUR.slam), DUR.squash, 0.08);
  return {
    scaleX: base * squash.scaleX,
    scaleY: base * squash.scaleY,
    opacity: clamp((frame - at) / 3),
    blur: (1 - clamp((frame - at) / 4)) * 10,
  };
}

export function slamStyle(frame: number, at: number, rotateDeg = 0): CSSProperties {
  const p = slamPose(frame, at);
  return {
    opacity: p.opacity,
    transform: `rotate(${rotateDeg}deg) scale(${p.scaleX}, ${p.scaleY})`,
    filter: p.blur > 0.2 ? `blur(${p.blur}px)` : undefined,
  };
}

/** Small pop (kickers, chips): 0.6 → 1 with outBack. */
export function popStyle(frame: number, at: number, rotateDeg = 0): CSSProperties {
  const t = progress(frame, at, DUR.pop, ease.outBack);
  return {
    opacity: clamp((frame - at) / 3),
    transform: `rotate(${rotateDeg}deg) scale(${mix(0.6, 1, t)})`,
  };
}

export type WhipDir = 1 | -1;

/** 0 = at rest, 1 = fully whipped away; `dir` −1 = leaves to the left. */
export interface WhipState {
  amount: number;
  dir: WhipDir;
}

/** Combine a whip-in (from the right) and a whip-out (to the left) into one state. */
export function whipState(frame: number, inAt: number | null, outAt: number | null): WhipState {
  const inT = inAt === null ? 1 : progress(frame, inAt, DUR.whipIn, ease.outCubic);
  const outT = outAt === null ? 0 : progress(frame, outAt, DUR.whipOut, ease.inCubic);
  if (outT > 0) {
    return {amount: outT, dir: -1};
  }
  return {amount: 1 - inT, dir: 1};
}

/** CSS for a whip: travel + skew + horizontal stretch + blur (reads as motion blur). */
export function whipStyle({amount, dir}: WhipState): CSSProperties {
  if (amount <= 0.001) {
    return {};
  }
  const stretch = 1 + 0.35 * Math.sin(Math.PI * amount);
  return {
    opacity: amount >= 0.999 ? 0 : 1,
    transform: `translateX(${dir * amount * WHIP_DISTANCE}px) skewX(${-dir * 14 * amount}deg) scaleX(${stretch})`,
    filter: `blur(${WHIP_BLUR * Math.sin(Math.PI * Math.min(amount, 0.5))}px)`,
  };
}

/** Eased move between two layout states (0 → 1), for re-stacking a screen. */
export function moveT(frame: number, at: number, duration: number = DUR.move): number {
  return progress(frame, at, duration, ease.inOutCubic);
}

/** Round a px value so held text stays crisp. */
export function px(value: number): number {
  return Math.round(value);
}
