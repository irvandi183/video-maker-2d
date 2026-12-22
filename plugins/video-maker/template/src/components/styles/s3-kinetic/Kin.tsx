import type {CSSProperties, ReactElement, ReactNode} from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {DUR, popStyle, slamStyle, whipState, whipStyle} from './motion';
import {Center} from './Type';
import type {Part} from '../../parts';
import {ease} from '../../../lib/easing';
import {clamp, progress} from '../../../lib/timing';

export type Enter = 'slam' | 'pop' | 'whip' | 'rise' | 'drop';
export type Exit = 'whip' | 'fade' | 'none';

const EXIT_FRAMES: Record<Exit, number> = {whip: DUR.whipOut, fade: 6, none: 0};

function enterStyle(enter: Enter, frame: number, tilt: number, fps: number): CSSProperties {
  switch (enter) {
    case 'slam':
      return slamStyle(frame, 0, tilt);
    case 'pop':
      return popStyle(frame, 0, tilt);
    case 'whip':
      return {...whipStyle(whipState(frame, 0, null)), rotate: `${tilt}deg`};
    case 'rise': {
      const t = progress(frame, 0, 11, ease.outBack);
      return {opacity: clamp(frame / 4), transform: `translateY(${Math.round((1 - t) * 90)}px) rotate(${tilt}deg)`};
    }
    case 'drop': {
      const s = spring({frame, fps, config: {damping: 13, stiffness: 160}});
      return {opacity: clamp(frame / 3), transform: `translateY(${Math.round((1 - s) * -260)}px) rotate(${tilt * s}deg)`};
    }
  }
}

function exitStyle(exit: Exit, frame: number, out: number): CSSProperties {
  if (exit === 'none' || frame < out) {
    return {};
  }
  if (exit === 'fade') {
    const t = progress(frame, out, EXIT_FRAMES.fade, ease.inCubic);
    return {opacity: 1 - t, transform: `scale(${1 - 0.12 * t})`};
  }
  return whipStyle(whipState(frame, null, out));
}

interface KinProps {
  /** Centre of the element on the 1080×1920 frame. */
  x: number;
  y: number;
  tilt?: number;
  enter: Enter;
  exit: Exit;
  /** Part length in frames (the exit ends on the last frame). */
  duration: number;
  children: ReactNode;
}

/** S3 entrance/exit wrapper; frames are part-local (0 = entrance). */
export function Kin({x, y, tilt = 0, enter, exit, duration, children}: KinProps): ReactElement {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <Center x={x} y={y}>
      <div style={exitStyle(exit, frame, duration - EXIT_FRAMES[exit])}>
        <div style={enterStyle(enter, frame, tilt, fps)}>{children}</div>
      </div>
    </Center>
  );
}

export interface KPieceOptions {
  from: number;
  to: number;
  x: number;
  y: number;
  tilt?: number;
  enter?: Enter;
  exit?: Exit;
  lane?: string;
}

/** One S3 sticker as an editable part (own CapCut clip). Frames are global. */
export function kpiece(id: string, o: KPieceOptions, node: ReactNode): Part {
  const duration = o.to - o.from;
  if (duration <= 0) {
    throw new Error(`Part ${id} has no duration (${o.from}–${o.to})`);
  }
  return {
    id,
    lane: o.lane ?? 'sticker',
    kind: 'overlay',
    from: o.from,
    duration,
    render: () => (
      <Kin x={o.x} y={o.y} tilt={o.tilt} enter={o.enter ?? 'pop'} exit={o.exit ?? 'whip'} duration={duration}>
        {node}
      </Kin>
    ),
  };
}
