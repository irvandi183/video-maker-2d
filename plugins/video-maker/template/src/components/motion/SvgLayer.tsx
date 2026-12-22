import type {CSSProperties, ReactElement, ReactNode} from 'react';
import {useVideoConfig} from 'remotion';

interface SvgLayerProps {
  children: ReactNode;
  style?: CSSProperties;
}

/** Full-frame SVG in composition px. Overflow is visible so the world survives camera zoom-outs. */
export function SvgLayer({children, style}: SvgLayerProps): ReactElement {
  const {width, height} = useVideoConfig();
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{position: 'absolute', inset: 0, overflow: 'visible', ...style}}
    >
      {children}
    </svg>
  );
}
