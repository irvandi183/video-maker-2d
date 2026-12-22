import type {ReactElement} from 'react';
import {TypeOn} from '../motion/TypeOn';
import {fonts, fontWeights} from '../../theme/fonts';
import {flatTravel} from '../../theme/flat-travel';

type Align = 'left' | 'center' | 'right';

interface HeadlineProps {
  /** Thin coral line. */
  top: string;
  /** Bold navy line. */
  bottom: string;
  /** Anchor x (meaning depends on align) and top y, in px. */
  x: number;
  y: number;
  sizeTop: number;
  sizeBottom: number;
  align?: Align;
  delay?: number;
  framesPerChar?: number;
  /** Bottom line starts when this share of the top line is typed. */
  overlap?: number;
}

const SHIFT: Record<Align, string> = {left: '0%', center: '-50%', right: '-100%'};

/** Two-line typewriter headline: light coral over bold navy (flat-travel style). */
export function Headline({
  top,
  bottom,
  x,
  y,
  sizeTop,
  sizeBottom,
  align = 'left',
  delay = 0,
  framesPerChar = 1.2,
  overlap = 0.7,
}: HeadlineProps): ReactElement {
  const bottomDelay = delay + Math.round(top.length * framesPerChar * overlap);
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `translateX(${SHIFT[align]})`,
        textAlign: align,
        fontFamily: fonts.display,
        textTransform: 'uppercase',
        lineHeight: 1.08,
      }}
    >
      <div style={{fontWeight: fontWeights.light, color: flatTravel.colors.coral, fontSize: sizeTop, letterSpacing: '0.04em'}}>
        <TypeOn text={top} delay={delay} framesPerChar={framesPerChar} />
      </div>
      <div style={{fontWeight: fontWeights.bold, color: flatTravel.colors.navy, fontSize: sizeBottom, letterSpacing: '0.01em'}}>
        <TypeOn text={bottom} delay={bottomDelay} framesPerChar={framesPerChar} />
      </div>
    </div>
  );
}
