import type {ReactElement} from 'react';
import {kinetic} from '../../../theme/s3-kinetic';

export type KineticIconName =
  | 'check'
  | 'house'
  | 'pin'
  | 'calendar'
  | 'plane'
  | 'clock'
  | 'instagram'
  | 'globe'
  | 'chat'
  | 'map'
  | 'key'
  | 'users'
  | 'store'
  | 'train'
  | 'school'
  | 'hospital'
  | 'road'
  | 'wall'
  | 'roof'
  | 'coins'
  | 'bolt'
  | 'kitchen'
  | 'question'
  | 'boat'
  | 'star'
  | 'shield'
  | 'mosque'
  | 'tree'
  | 'run'
  | 'playground';

/** 24×24 line icons drawn for this style (no third-party icon set). */
const PATHS: Record<KineticIconName, string> = {
  check: 'M5 12.6l4.4 4.4L19 7.4',
  house: 'M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6',
  pin: 'M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 0 1 13 0c0 4.9-6.5 11-6.5 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  calendar: 'M4 6.5h16V20H4zM4 10.5h16M8.5 3.5v4M15.5 3.5v4M8 14h2M12 14h2M8 17h2M12 17h2',
  plane: 'M12 2.5c.8 0 1.5.7 1.5 1.5v5.5l7.5 4.5v2l-7.5-2.5v4.5l2 1.5v1.5l-3.5-1-3.5 1V20l2-1.5V14l-7.5 2.5v-2l7.5-4.5V4c0-.8.7-1.5 1.5-1.5z',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3.5 2',
  instagram: 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM17.5 6.5h.01',
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z',
  chat: 'M4 5h16v11H9l-5 4zM8 9.5h8M8 12.5h5',
  map: 'M9 4L3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5zM9 4v13.5M15 6.5V20',
  key: 'M14.5 3a6.5 6.5 0 0 0-6.2 8.5L3 16.8V21h4.2v-2.2h2.2v-2.2h2.2l1.3-1.3A6.5 6.5 0 1 0 14.5 3zM16.5 7.5h.01',
  users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.4c2.1.6 3.5 2.6 3.5 5.6',
  store: 'M3 9l1.5-5h15L21 9M3 9h18M3 9c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3s3-1.3 3-3M5 12v8h14v-8M10 20v-4h4v4',
  train: 'M7 3h10a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM4 10h16M8 13.5h.01M16 13.5h.01M8 17l-2.5 4M16 17l2.5 4M9 6.5h6',
  school: 'M2 21h20M4 21V11h16v10M12 3l9 6H3zM10 21v-5h4v5M7 14h1M16 14h1',
  hospital: 'M4 4h16v16H4zM12 8v8M8 12h8',
  road: 'M8 3L4 21M16 3l4 18M12 4v3M12 10v3M12 16v4',
  wall: 'M3 5h18v14H3zM3 9.7h18M3 14.3h18M8 5v4.7M16 5v4.7M12 9.7v4.6M8 14.3V19M16 14.3V19',
  roof: 'M2 14L12 6l10 8zM12 6v8M7 14l5-4 5 4M2 18h20',
  coins: 'M12 4c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3zM4 7v5c0 1.7 3.6 3 8 3s8-1.3 8-3V7M4 12v5c0 1.7 3.6 3 8 3s8-1.3 8-3v-5',
  bolt: 'M13 2L4 14h7l-1 8 9-12h-7z',
  kitchen: 'M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM2 10h20M8 4.5V7M12 3.5V7M16 4.5V7',
  question: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01',
  boat: 'M3 15h18l-2.5 5h-13zM12 3v12M12 4.5l6 8.5h-6',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
  shield: 'M12 3l7 3v5.5c0 4.6-3.2 8-7 9.5-3.8-1.5-7-4.9-7-9.5V6zM8.5 12l2.5 2.5 4.5-5',
  mosque: 'M4 21h16M6 21v-7h12v7M6 14c0-3.3 2.7-6 6-6s6 2.7 6 6M12 8V5M12 3h.01M10 21v-3.5a2 2 0 0 1 4 0V21',
  tree: 'M12 21v-6M12 3a5 5 0 0 1 4.8 6.4A4.5 4.5 0 0 1 15.5 18h-7a4.5 4.5 0 0 1-1.3-8.6A5 5 0 0 1 12 3zM12 15l-2.5-2.5M12 13l2.5-2.5',
  run: 'M15 5.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM13.5 7.5L11 13M9 9.5l4.5-2 3 3M11 13l3 3-1 5M11 13l-3 2.5H5',
  playground: 'M4 21L8 3h8l4 18M10 3v10M14 3v10M9 13h6',
};

interface KineticIconProps {
  name: KineticIconName;
  size: number;
  color: string;
  strokeWidth?: number;
  /** 0→1 stroke draw-on (1 = fully drawn). */
  draw?: number;
}

export function KineticIcon({name, size, color, strokeWidth = kinetic.stroke.icon, draw = 1}: KineticIconProps): ReactElement {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{display: 'block', overflow: 'visible'}}>
      <path
        d={PATHS[name]}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={1 - draw}
      />
    </svg>
  );
}
