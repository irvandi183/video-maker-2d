import type {ReactElement} from 'react';

export type IconName = 'clock' | 'users' | 'calendar' | 'gift' | 'star' | 'pin' | 'car' | 'train' | 'school' | 'cart' | 'house' | 'bed' | 'bath' | 'land';

/** Simple 24×24 line icons drawn for this repo (no third-party icon set). */
const PATHS: Record<IconName, string> = {
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3.5 2',
  users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.4c2.1.6 3.5 2.6 3.5 5.6',
  calendar: 'M4 6.5h16V20H4zM4 10.5h16M8.5 3.5v4M15.5 3.5v4M8 14h2M12 14h2M8 17h2M12 17h2',
  gift: 'M4.5 12v8.5h15V12M3 8h18v4H3zM12 8v12.5M12 8C10.5 3.5 6 3.5 6.5 6.2 6.8 7.8 9.5 8 12 8zM12 8c1.5-4.5 6-4.5 5.5-1.8C17.2 7.8 14.5 8 12 8z',
  star: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z',
  bed: 'M3 18V7M3 13h18v5M21 18v-3a3 3 0 0 0-3-3h-7v1M7 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
  bath: 'M4 12h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-3zM6 12V6a2 2 0 0 1 4 0M7 19l-1 2M17 19l1 2',
  land: 'M3 20l4-14h10l4 14H3zM9 6l-1.5 14M15 6l1.5 14M4.5 13h15',
  house: 'M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6',
  pin: 'M12 21s-7-7.2-7-12a7 7 0 0 1 14 0c0 4.8-7 12-7 12zM12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5',
  car: 'M4 16v-4l2-5h12l2 5v4M3 16h18v2H3zM7 18v2M17 18v2M4 12h16M7.5 14.5h.01M16.5 14.5h.01',
  train: 'M6 4h12a2 2 0 0 1 2 2v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a2 2 0 0 1 2-2zM4 11h16M8 21l2-3M16 21l-2-3M8 14.5h.01M16 14.5h.01',
  school: 'M2 9l10-5 10 5-10 5L2 9zM6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6',
  cart: 'M3 4h2l2.5 11h11L21 7H6.2M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2M17 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2',
};

interface IconProps {
  name: IconName;
  size: number;
  color: string;
  strokeWidth?: number;
  /** 0→1 stroke draw-on progress (1 = fully drawn). */
  draw?: number;
}

export function Icon({name, size, color, strokeWidth = 2, draw = 1}: IconProps): ReactElement {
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

export function isIconName(value: string): value is IconName {
  return value in PATHS;
}
