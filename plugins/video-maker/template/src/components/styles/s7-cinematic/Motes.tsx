import type {ReactElement} from 'react';
import {AbsoluteFill} from 'remotion';
import {motesAt, type MoteSpec} from '../../../lib/drift';

/** Gold dust over the S7 light field: far motes small and slow, near ones big, soft and faster (parallax). */
const SPEC: MoteSpec = {seed: 's7-motes', count: 54, width: 1920, height: 1080, rise: 1.1, margin: 80};

export interface MotesProps {
  /** Frame on the shared clock (LightField passes local frame + offset). */
  time: number;
  color: string;
  /** 0–1 overall opacity. */
  opacity?: number;
  /** Extra blur when UI sits in front (px). */
  defocus?: number;
}

export function Motes({time, color, opacity = 1, defocus = 0}: MotesProps): ReactElement {
  const motes = motesAt(time, SPEC);
  return (
    <AbsoluteFill style={{opacity, filter: defocus > 0 ? `blur(${defocus * 0.5}px)` : undefined}}>
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{position: 'absolute', inset: 0}}>
        <defs>
          <radialGradient id="s7-mote">
            <stop offset="0%" stopColor={color} stopOpacity={1} />
            <stop offset="35%" stopColor={color} stopOpacity={0.55} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </radialGradient>
        </defs>
        {motes.map((m, i) => (
          <circle key={i} cx={m.x.toFixed(1)} cy={m.y.toFixed(1)} r={(m.r * (m.depth > 0.8 ? 3.2 : 2)).toFixed(2)} fill="url(#s7-mote)" opacity={m.alpha.toFixed(3)} />
        ))}
      </svg>
    </AbsoluteFill>
  );
}
