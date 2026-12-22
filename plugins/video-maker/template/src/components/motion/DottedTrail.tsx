import {useMemo, type ReactElement} from 'react';
import {getLength} from '@remotion/paths';
import {samplePath} from '../../lib/path';
import {trailDots} from '../../lib/trail';

interface DottedTrailProps {
  d: string;
  /** Head position along the path, 0–1 (usually the same value as the object's FollowPath progress). */
  head: number;
  color: string;
  count?: number;
  /** Trail length as a fraction of the path. */
  length?: number;
  seed?: string;
  minSize?: number;
  maxSize?: number;
  spread?: number;
}

/** Particle trail that stays in space and fades behind a moving object. Render inside <SvgLayer>. */
export function DottedTrail({
  d,
  head,
  color,
  count = 140,
  length = 0.35,
  seed = 'trail',
  minSize = 1.2,
  maxSize = 4,
  spread = 10,
}: DottedTrailProps): ReactElement {
  const total = useMemo(() => getLength(d), [d]);
  const dots = trailDots(head, {count, length, seed, minSize, maxSize, spread});
  return (
    <g>
      {dots.map((dot) => {
        const s = samplePath(d, dot.t * total);
        return (
          <circle
            key={dot.t}
            cx={s.x - s.ty * dot.offset}
            cy={s.y + s.tx * dot.offset}
            r={dot.size}
            fill={color}
            opacity={dot.opacity}
          />
        );
      })}
    </g>
  );
}
