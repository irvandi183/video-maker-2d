import type {ReactElement} from 'react';
import {flatTravel} from '../../theme/flat-travel';

interface PlaneProps {
  /** Rendered width in px. */
  size: number;
}

const {colors} = flatTravel;
const VIEW = {width: 120, height: 70} as const;

const WINGS = ['M66 30 L44 4 L53 2 L82 30 Z', 'M66 40 L44 66 L53 68 L82 40 Z'];
const STABILIZERS = ['M22 31 L10 16 L17 15 L32 31 Z', 'M22 39 L10 54 L17 55 L32 39 Z'];
const FUSELAGE = 'M14 35 C14 30 18 28 26 28 L96 28 C108 28 116 31 116 35 C116 39 108 42 96 42 L26 42 C18 42 14 40 14 35 Z';
const TAIL = 'M14 35 C14 31 17 29 22 29 L25 29 L25 41 L22 41 C17 41 14 39 14 35 Z';
const ENGINES = [
  {cx: 58, cy: 17},
  {cx: 58, cy: 53},
];

interface PartsProps {
  fill?: string;
  outline?: boolean;
}

function PlaneParts({fill, outline = true}: PartsProps): ReactElement {
  const line = outline ? {stroke: colors.navy, strokeWidth: 2.2, strokeLinejoin: 'round' as const} : {};
  return (
    <g>
      {WINGS.map((d) => (
        <path key={d} d={d} fill={fill ?? colors.planeBody} {...line} />
      ))}
      {ENGINES.map((e) => (
        <ellipse key={e.cy} cx={e.cx} cy={e.cy} rx={6} ry={3.6} fill={fill ?? colors.coral} {...line} />
      ))}
      {STABILIZERS.map((d) => (
        <path key={d} d={d} fill={fill ?? colors.coral} {...line} />
      ))}
      <path d={FUSELAGE} fill={fill ?? colors.planeBody} {...line} />
      <path d={TAIL} fill={fill ?? colors.coral} {...line} />
    </g>
  );
}

/** Top-down cartoon plane facing right (+x), with a soft offset shadow. */
export function Plane({size}: PlaneProps): ReactElement {
  return (
    <svg
      width={size}
      height={(size * VIEW.height) / VIEW.width}
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      style={{overflow: 'visible', display: 'block'}}
    >
      <g transform="translate(5 9)">
        <PlaneParts fill={colors.planeShadow} outline={false} />
      </g>
      <PlaneParts />
    </svg>
  );
}
