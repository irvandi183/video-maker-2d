import {useId, useMemo, type ReactElement} from 'react';
import {getLength} from '@remotion/paths';
import {clamp} from '../../lib/timing';
import {safeId} from '../../lib/layout';

interface DrawPathProps {
  d: string;
  /** Head of the drawn segment, 0–1. */
  progress: number;
  /** Tail of the drawn segment, 0–1 (animate it to erase the line). */
  start?: number;
  stroke: string;
  strokeWidth: number;
  /** [dash, gap] for a dashed line that still draws on smoothly. */
  dash?: readonly [number, number];
  opacity?: number;
}

const HUGE = 20000;

/** Trim-path style stroke draw-on. Render inside <SvgLayer>. */
export function DrawPath({d, progress, start = 0, stroke, strokeWidth, dash, opacity = 1}: DrawPathProps): ReactElement | null {
  const maskId = `draw-${safeId(useId())}`;
  const length = useMemo(() => getLength(d), [d]);
  const head = clamp(progress);
  const tail = clamp(start);
  const visible = Math.max(0, head - tail) * length;
  if (visible < 0.5) {
    return null;
  }
  const trim = {
    strokeDasharray: `${visible} ${length + strokeWidth * 2}`,
    strokeDashoffset: -tail * length,
  };
  const common = {d, fill: 'none', strokeWidth, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};
  if (!dash) {
    return <path {...common} {...trim} stroke={stroke} opacity={opacity} />;
  }
  return (
    <g opacity={opacity}>
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x={-HUGE / 2} y={-HUGE / 2} width={HUGE} height={HUGE}>
          <path {...common} {...trim} stroke="#fff" strokeWidth={strokeWidth + 4} />
        </mask>
      </defs>
      <path {...common} stroke={stroke} strokeDasharray={`${dash[0]} ${dash[1]}`} mask={`url(#${maskId})`} />
    </g>
  );
}
