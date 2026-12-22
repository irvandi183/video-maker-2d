import {useMemo, type ReactElement} from 'react';
import {useVideoConfig} from 'remotion';
import {wavyLine} from '../../lib/shapes';
import {px} from '../../lib/layout';
import {flatTravel} from '../../theme/flat-travel';

interface GroundProps {
  /** Line height in px. Defaults to the style's ground ratio. */
  y?: number;
  /** How far the line extends beyond the frame on each side, in frame widths (for camera pans). */
  overscan?: number;
  amplitude?: number;
  seed?: string;
}

/** Slightly wobbly navy horizon line. Render inside <SvgLayer>. */
export function Ground({y, overscan = 2, amplitude = 1.6, seed = 'ground'}: GroundProps): ReactElement {
  const {width, height} = useVideoConfig();
  const lineY = y ?? height * flatTravel.layout.groundRatio;
  const d = useMemo(
    () =>
      wavyLine({
        x0: -width * overscan,
        x1: width * (1 + overscan),
        y: lineY,
        amplitude: px(amplitude, width),
        segments: 24 * (1 + 2 * overscan),
        seed,
      }),
    [width, overscan, lineY, amplitude, seed],
  );
  return (
    <path
      d={d}
      fill="none"
      stroke={flatTravel.colors.navy}
      strokeWidth={px(flatTravel.stroke.base * 0.8, width)}
      strokeLinecap="round"
    />
  );
}
