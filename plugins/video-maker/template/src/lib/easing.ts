import {Easing} from 'remotion';
import type {EasingFn} from './timing';

/**
 * House easing presets. See references/motion-quality.md (video-maker skill) for when to use which.
 */
export const ease = {
  /** Constant motion only (cloud drift, continuous spin). */
  linear: (t: number): number => t,
  /** Default settle. */
  outCubic: Easing.out(Easing.cubic),
  /** Exits. */
  inCubic: Easing.in(Easing.cubic),
  /** Position & camera moves. */
  inOutCubic: Easing.inOut(Easing.cubic),
  /** Entrances with a small overshoot. */
  outBack: Easing.out(Easing.back(1.4)),
  /** Long travels that land with a slight bounce (~4 % overshoot: outBack's ~8 % is too far on 1000+ px). */
  outBackSoft: Easing.out(Easing.back(1)),
  /** Fast start, long soft landing (whips, counters). */
  outExpo: Easing.out(Easing.exp),
  /** Gentle float / path travel. */
  inOutSine: Easing.inOut(Easing.sin),
} satisfies Record<string, EasingFn>;

export type EaseName = keyof typeof ease;
