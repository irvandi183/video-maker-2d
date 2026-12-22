import type {ReactElement} from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {wrap} from '../../lib/layout';
import {Cloud, type CloudVariant} from './Cloud';
import {SvgLayer} from '../motion/SvgLayer';

export interface CloudSpec {
  x: number;
  y: number;
  scale?: number;
  variant?: CloudVariant;
}

interface CloudLayerProps {
  clouds: readonly CloudSpec[];
  /** Camera x used by the foreground <Camera>; this layer moves by cameraX × depth. */
  cameraX?: number;
  cameraY?: number;
  /** Parallax factor: 0 = fixed to screen, 1 = moves with the world. */
  depth?: number;
  /** Constant drift in px per frame (negative = left). */
  drift?: number;
  /** Loop clouds horizontally so long pans never run out of sky. */
  loop?: boolean;
}

/** Parallax cloud layer. Place it outside <Camera>. */
export function CloudLayer({
  clouds,
  cameraX = 0,
  cameraY = 0,
  depth = 0.4,
  drift = -0.15,
  loop = true,
}: CloudLayerProps): ReactElement {
  const frame = useCurrentFrame();
  const {width} = useVideoConfig();
  const margin = width * 0.3;
  return (
    <SvgLayer>
      {clouds.map((cloud, i) => {
        const rawX = cloud.x - cameraX * depth + frame * drift;
        const x = loop ? wrap(rawX, -margin, width + margin) : rawX;
        return (
          <Cloud
            key={`${cloud.x}-${cloud.y}-${i}`}
            x={x}
            y={cloud.y - cameraY * depth}
            scale={cloud.scale}
            variant={cloud.variant}
          />
        );
      })}
    </SvgLayer>
  );
}
