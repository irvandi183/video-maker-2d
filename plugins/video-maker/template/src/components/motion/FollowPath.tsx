import {useMemo, type ReactElement, type ReactNode} from 'react';
import {getLength} from '@remotion/paths';
import {angleOf, samplePath} from '../../lib/path';
import {clamp} from '../../lib/timing';

interface FollowPathProps {
  d: string;
  /** 0–1 along the path. */
  progress: number;
  children: ReactNode;
  /** Rotate children to face the travel direction (children must face +x / right). */
  orient?: boolean;
  /** Extra rotation in degrees. */
  angleOffset?: number;
}

/** Positions children (centered) on a path point, optionally rotated along the tangent. */
export function FollowPath({d, progress, children, orient = true, angleOffset = 0}: FollowPathProps): ReactElement {
  const total = useMemo(() => getLength(d), [d]);
  const sample = samplePath(d, clamp(progress) * total);
  const angle = orient ? angleOf(sample) : 0;
  return (
    <div
      style={{
        position: 'absolute',
        left: sample.x,
        top: sample.y,
        transform: `translate(-50%, -50%) rotate(${angle + angleOffset}deg)`,
      }}
    >
      {children}
    </div>
  );
}
