import {useId, type ReactElement} from 'react';
import {useVideoConfig} from 'remotion';
import {CLOUD_BOX, CLOUD_PATH} from '../../lib/shapes';
import {px, safeId} from '../../lib/layout';
import {flatTravel} from '../../theme/flat-travel';

export type CloudVariant = 'front' | 'back';

export interface CloudProps {
  /** Top-left of the cloud box in px. */
  x: number;
  y: number;
  /** 1 = 200px wide at 1280 reference width. */
  scale?: number;
  variant?: CloudVariant;
}

const {colors, stroke} = flatTravel;

/** Front cloud: outlined, shaded bottom band, offset shadow. Back cloud: flat. Render inside <SvgLayer>. */
export function Cloud({x, y, scale = 1, variant = 'back'}: CloudProps): ReactElement {
  const {width} = useVideoConfig();
  const clipId = `cloud-${safeId(useId())}`;
  const s = px(scale, width);
  const transform = `translate(${x} ${y}) scale(${s})`;
  if (variant === 'back') {
    return <path d={CLOUD_PATH} transform={transform} fill={colors.cloudBack} />;
  }
  const strokeWidth = px(stroke.base, width) / s;
  return (
    <g transform={transform}>
      <defs>
        <clipPath id={clipId}>
          <path d={CLOUD_PATH} />
        </clipPath>
      </defs>
      <path d={CLOUD_PATH} transform="translate(-10 9)" fill={colors.planeShadow} />
      <path d={CLOUD_PATH} fill={colors.cloudFront} />
      <rect
        x={0}
        y={CLOUD_BOX.height * 0.72}
        width={CLOUD_BOX.width}
        height={CLOUD_BOX.height}
        fill={colors.cloudShade}
        clipPath={`url(#${clipId})`}
      />
      <path d={CLOUD_PATH} fill="none" stroke={colors.navy} strokeWidth={strokeWidth} strokeLinejoin="round" />
    </g>
  );
}
