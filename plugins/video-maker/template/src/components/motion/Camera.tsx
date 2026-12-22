import type {ReactElement, ReactNode} from 'react';
import {AbsoluteFill} from 'remotion';

interface CameraProps {
  children: ReactNode;
  /** World offset of the camera center from the frame center, in px. */
  x?: number;
  y?: number;
  zoom?: number;
  rotate?: number;
}

/**
 * Continuous camera: everything inside moves together. Pan with x/y, zoom around the frame
 * center. Layers that need parallax (back clouds) live outside and read the same camera values.
 */
export function Camera({children, x = 0, y = 0, zoom = 1, rotate = 0}: CameraProps): ReactElement {
  return (
    <AbsoluteFill
      style={{
        transform: `scale(${zoom}) rotate(${rotate}deg) translate(${-x}px, ${-y}px)`,
        transformOrigin: '50% 50%',
      }}
    >
      {children}
    </AbsoluteFill>
  );
}
