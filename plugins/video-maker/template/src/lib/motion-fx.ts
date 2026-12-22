import {clamp} from './timing';

export interface SwingOptions {
  /** Starting angle in degrees (the tag is released from here). */
  amplitudeDeg: number;
  /** Oscillations per second. */
  frequencyHz: number;
  /** Exponential decay per second; higher = settles faster. */
  decay: number;
}

/**
 * Damped pendulum angle (degrees) `frame` frames after release.
 * Before release (frame < 0) the object holds its starting angle.
 */
export function dampedSwing(frame: number, fps: number, {amplitudeDeg, frequencyHz, decay}: SwingOptions): number {
  const t = Math.max(0, frame) / fps;
  return amplitudeDeg * Math.exp(-decay * t) * Math.cos(2 * Math.PI * frequencyHz * t);
}

export interface Squash {
  scaleX: number;
  scaleY: number;
}

/**
 * Squash & stretch after a landing: squashes on impact, wobbles back to 1.
 * `frame` is counted from the landing frame; outside [0, duration] the shape is neutral.
 */
export function landingSquash(frame: number, duration: number, strength = 0.25): Squash {
  if (frame < 0 || frame > duration || duration <= 0) {
    return {scaleX: 1, scaleY: 1};
  }
  const t = frame / duration;
  const wobble = Math.exp(-4 * t) * Math.cos(t * Math.PI * 3);
  return {scaleX: 1 + strength * 0.8 * wobble, scaleY: 1 - strength * wobble};
}

/**
 * Deterministic camera-shake offset (px) that fades out over `duration` frames from `start`.
 * Zero outside the window; never random so renders are reproducible.
 */
export function shake(frame: number, start: number, duration: number, amplitude: number): {x: number; y: number} {
  const local = frame - start;
  if (local < 0 || local >= duration || duration <= 0) {
    return {x: 0, y: 0};
  }
  const fade = 1 - local / duration;
  return {x: amplitude * fade * Math.sin(local * 2.9), y: amplitude * 0.6 * fade * Math.cos(local * 3.7)};
}

/**
 * CSS `text-shadow` that draws a solid outline of `width` px around text (sticker look),
 * built from `steps` offsets on a circle. Works on any background, unlike -webkit-text-stroke.
 */
export function outlineShadow(width: number, color: string, steps = 16): string {
  const count = Math.max(4, Math.round(steps));
  const parts: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2;
    const x = (Math.cos(angle) * width).toFixed(2);
    const y = (Math.sin(angle) * width).toFixed(2);
    parts.push(`${x}px ${y}px 0 ${color}`);
  }
  return parts.join(', ');
}

/**
 * Position (0→1 across the element) of a light streak sweeping over a surface,
 * or `null` when the streak is outside its window.
 */
export function sheenPosition(frame: number, start: number, duration: number): number | null {
  if (duration <= 0 || frame < start || frame > start + duration) {
    return null;
  }
  return clamp((frame - start) / duration);
}
