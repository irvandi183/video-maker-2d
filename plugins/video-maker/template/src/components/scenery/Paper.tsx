import type {ReactElement} from 'react';
import {AbsoluteFill} from 'remotion';

interface PaperProps {
  /** Any CSS color, or 'transparent' for alpha overlays. */
  color: string;
}

export function Paper({color}: PaperProps): ReactElement {
  return <AbsoluteFill style={{backgroundColor: color}} />;
}
