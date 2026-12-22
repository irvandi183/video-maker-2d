import type {CSSProperties, ReactElement, ReactNode} from 'react';
import {Img, OffthreadVideo, staticFile, useVideoConfig} from 'remotion';
import {cycle} from '../../lib/promo-layout';
import {outlineShadow} from '../../lib/motion-fx';
import {DISPLAY_FONT, displayWeights} from '../../theme/display-font';
import {promo} from '../../theme/promo';

/** Design unit: 1 = 1px on a 1080-wide portrait frame; scales for landscape/square. */
export function useUnit(): number {
  const {width, height} = useVideoConfig();
  return Math.min(width, height) / 1080;
}

interface OutlinedTextProps {
  children: ReactNode;
  /** Font size in design px (multiplied by unit). */
  size: number;
  color: string;
  outline: string;
  /** Outline width as a fraction of font size (≈0.06–0.08 per DESIGN-RULES). */
  outlineRatio?: number;
  weight?: number;
  style?: CSSProperties;
}

/** Sticker-style text: thick solid outline + soft drop shadow (no ghost duplicate). */
export function OutlinedText({children, size, color, outline, outlineRatio = 0.07, weight = displayWeights.black, style}: OutlinedTextProps): ReactElement {
  const unit = useUnit();
  const px = size * unit;
  return (
    <div
      style={{
        fontFamily: DISPLAY_FONT,
        fontWeight: weight,
        fontSize: px,
        lineHeight: 0.95,
        letterSpacing: '-0.015em',
        color,
        textShadow: outlineShadow(px * outlineRatio, outline, 24),
        filter: `drop-shadow(0 ${8 * unit}px ${6 * unit}px ${promo.colors.shadow})`,
        whiteSpace: 'nowrap',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

const VIDEO_EXT = /\.(mp4|mov|webm|m4v)$/i;

interface MediaFillProps {
  /** Path inside `public/` (footage or photo). Empty = placeholder. */
  src?: string;
  /** Placeholder caption and alt text. */
  label: string;
  /** Placeholder colour index. */
  tone: number;
  /** Ken Burns scale (1 = none). */
  zoom?: number;
  /** Seconds to skip at the start of a video (trim in). */
  trimStartSec?: number;
}

/** Fills its parent with footage, a photo, or a labelled placeholder. */
export function MediaFill({src, label, tone, zoom = 1, trimStartSec = 0}: MediaFillProps): ReactElement {
  const {fps} = useVideoConfig();
  const unit = useUnit();
  const fill: CSSProperties = {position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${zoom})`};
  if (src && VIDEO_EXT.test(src)) {
    return <OffthreadVideo src={staticFile(src)} muted startFrom={Math.round(trimStartSec * fps)} style={fill} />;
  }
  if (src) {
    return <Img src={staticFile(src)} alt={label} style={fill} />;
  }
  const [light, dark] = cycle(promo.placeholders, tone);
  return (
    <div style={{...fill, background: `radial-gradient(circle at 72% 24%, ${promo.colors.sheen} 0, transparent 40%), linear-gradient(160deg, ${light}, ${dark})`, display: 'grid', placeItems: 'center'}}>
      <span style={{fontFamily: DISPLAY_FONT, fontWeight: displayWeights.bold, fontSize: 34 * unit, letterSpacing: '0.2em', color: promo.colors.white, opacity: 0.55, textTransform: 'uppercase'}}>
        {label}
      </span>
    </div>
  );
}

interface SheenProps {
  /** 0→1 position of the streak, or null to hide. */
  position: number | null;
  angleDeg?: number;
}

/** Diagonal light streak; place inside an element with `overflow: hidden`. */
export function Sheen({position, angleDeg = 20}: SheenProps): ReactElement | null {
  if (position === null) {
    return null;
  }
  const x = -60 + position * 220;
  return (
    <div
      style={{
        position: 'absolute',
        top: '-50%',
        bottom: '-50%',
        left: `${x}%`,
        width: '28%',
        background: `linear-gradient(90deg, transparent, ${promo.colors.sheen}, transparent)`,
        transform: `rotate(${angleDeg}deg)`,
        pointerEvents: 'none',
      }}
    />
  );
}
