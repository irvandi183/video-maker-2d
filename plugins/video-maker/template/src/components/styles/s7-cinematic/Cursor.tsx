import type {ReactElement} from 'react';
import {useCurrentFrame} from 'remotion';
import {ease} from '../../../lib/easing';
import {tween} from '../../../lib/keyframes';
import {progress} from '../../../lib/timing';
import {s7} from '../../../theme/s7-cinematic';

export interface CursorKey {
  /** Local frame. */
  at: number;
  x: number;
  y: number;
}

export interface CursorProps {
  /** Path keys; the cursor eases between them. */
  keys: readonly CursorKey[];
  /** Local frames of clicks (press + gold ring). */
  clicks?: readonly number[];
  appearAt?: number;
  /** Local frame the cursor fades away. */
  exitAt?: number;
  scale?: number;
}

/** Pointer that glides between keys and clicks with a press + gold ring (reference toolbar beats). */
export function Cursor({keys, clicks = [], appearAt = 0, exitAt, scale = 1}: CursorProps): ReactElement {
  const frame = useCurrentFrame();
  const [x, y] = tween(frame, keys.map((k) => ({at: k.at, v: [k.x, k.y]})), ease.inOutCubic);
  const show = progress(frame, appearAt, 8, ease.outCubic) * (exitAt === undefined ? 1 : 1 - progress(frame, exitAt, 8, ease.inCubic));
  const press = clicks.reduce((acc, c) => Math.max(acc, frame >= c && frame < c + 8 ? 1 - Math.abs(frame - c - 3) / 4 : 0), 0);
  return (
    <div style={{position: 'absolute', left: x, top: y, opacity: show, transform: `scale(${scale * (1 - 0.14 * Math.max(0, press))})`, transformOrigin: '0 0'}}>
      {clicks.map((c) => {
        const r = progress(frame, c, 16, ease.outCubic);
        if (frame < c || r >= 1) {
          return null;
        }
        return (
          <div
            key={c}
            style={{
              position: 'absolute',
              left: -30 * (0.4 + r),
              top: -30 * (0.4 + r),
              width: 60 * (0.4 + r),
              height: 60 * (0.4 + r),
              borderRadius: '50%',
              border: `3px solid ${s7.colors.goldLight}`,
              opacity: 1 - r,
            }}
          />
        );
      })}
      <svg width={40} height={44} viewBox="0 0 40 44" style={{filter: 'drop-shadow(0 6px 14px rgba(0,0,0,0.6))'}}>
        <path d="M3 2 L3 34 L12 26 L18 40 L24 37 L18 24 L30 24 Z" fill={s7.colors.ink} stroke={s7.colors.bg} strokeWidth={2.4} strokeLinejoin="round" />
      </svg>
    </div>
  );
}
