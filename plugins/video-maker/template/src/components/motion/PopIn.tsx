import type {CSSProperties, ReactElement, ReactNode} from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

interface PopInProps {
  children: ReactNode;
  /** Center position in composition px. */
  x: number;
  y: number;
  delay?: number;
  /** Starting scale (0 = from nothing). */
  from?: number;
  /** Lower = bouncier. 12–14 is the house default. */
  damping?: number;
  style?: CSSProperties;
}

/** Places children centered at (x, y) and pops them in with a spring overshoot. */
export function PopIn({children, x, y, delay = 0, from = 0, damping = 12, style}: PopInProps): ReactElement {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const local = frame - delay;
  const s = spring({frame: local, fps, config: {damping, stiffness: 170, mass: 0.7}});
  const scale = from + (1 - from) * s;
  const opacity = interpolate(local, [0, 3], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `translate(-50%, -50%) scale(${scale})`,
        opacity,
        ...style,
      }}
    >
      {children}
    </div>
  );
}
