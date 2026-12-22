import type {CSSProperties, ReactElement} from 'react';
import {useCurrentFrame} from 'remotion';
import {typedText} from '../../lib/typewriter';

interface TypeOnProps {
  text: string;
  delay?: number;
  framesPerChar?: number;
  style?: CSSProperties;
}

/**
 * Typewriter text. The untyped remainder is rendered invisible so the layout never shifts
 * (centered or right-aligned text stays put while typing).
 */
export function TypeOn({text, delay = 0, framesPerChar = 1.5, style}: TypeOnProps): ReactElement {
  const frame = useCurrentFrame();
  const visible = typedText(text, frame, framesPerChar, delay);
  return (
    <span style={{whiteSpace: 'pre', ...style}}>
      {visible}
      <span style={{opacity: 0}}>{text.slice(visible.length)}</span>
    </span>
  );
}
