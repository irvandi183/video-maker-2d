import type {CSSProperties, ReactElement, ReactNode} from 'react';
import {outlineShadow} from '../../../lib/motion-fx';
import '../../../theme/display-font';
import {kinetic} from '../../../theme/s3-kinetic';

const {family, weights} = kinetic.font;

/** Stacked hard shadows = solid 3D extrude down-right (kinetic promo numerals). */
export function extrudeShadow(depth: number, color: string, outline?: {width: number; color: string}): string {
  const steps = Math.max(1, Math.round(depth / 2));
  const extrude = Array.from({length: steps}, (_, i) => {
    const d = ((i + 1) / steps) * depth;
    return `${d.toFixed(1)}px ${d.toFixed(1)}px 0 ${color}`;
  });
  const ring = outline ? [outlineShadow(outline.width, outline.color, 20)] : [];
  return [...ring, ...extrude].join(', ');
}

interface ExtrudeTextProps {
  children: ReactNode;
  size: number;
  color: string;
  depthColor: string;
  /** Extrude depth as a fraction of font size. */
  depthRatio?: number;
  outline?: string;
  weight?: number;
  italic?: boolean;
  style?: CSSProperties;
}

export function ExtrudeText({children, size, color, depthColor, depthRatio = 0.035, outline, weight = weights.black, italic = false, style}: ExtrudeTextProps): ReactElement {
  const ring = outline ? {width: size * kinetic.stroke.sticker * 0.8, color: outline} : undefined;
  return (
    <div
      style={{
        fontFamily: family,
        fontFeatureSettings: kinetic.font.features,
        fontWeight: weight,
        fontStyle: italic ? 'italic' : 'normal',
        fontSize: size,
        lineHeight: 0.9,
        letterSpacing: '-0.02em',
        color,
        textShadow: extrudeShadow(size * depthRatio, depthColor, ring),
        whiteSpace: 'nowrap',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

interface PillProps {
  children: ReactNode;
  size: number;
  color: string;
  background: string;
  style?: CSSProperties;
}

/** Tracked caps on a solid pill (kicker / header tape). */
export function Pill({children, size, color, background, style}: PillProps): ReactElement {
  return (
    <div
      style={{
        display: 'inline-block',
        padding: `${size * 0.28}px ${size * 0.62}px ${size * 0.22}px`,
        borderRadius: kinetic.radius.chip,
        background,
        color,
        fontFamily: family,
        fontFeatureSettings: kinetic.font.features,
        fontWeight: weights.black,
        fontSize: size,
        lineHeight: 1,
        letterSpacing: '0.08em',
        whiteSpace: 'nowrap',
        boxShadow: `0 10px 0 ${kinetic.colors.shadow}`,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

interface KickerProps {
  light: string;
  bold?: string;
  size: number;
  color: string;
  boldColor?: string;
}

/** L1 kicker: Light Italic + optional Bold word (DESIGN-RULES §2). */
export function Kicker({light, bold, size, color, boldColor = color}: KickerProps): ReactElement {
  return (
    <div style={{fontFamily: family, fontFeatureSettings: kinetic.font.features, fontSize: size, lineHeight: 1, whiteSpace: 'nowrap', color}}>
      <span style={{fontWeight: weights.light, fontStyle: 'italic'}}>{light}</span>
      {bold ? <span style={{fontWeight: weights.extrabold, color: boldColor}}> {bold}</span> : null}
    </div>
  );
}

interface CenterProps {
  /** Centre of the element on the 1080×1920 frame. */
  x: number;
  y: number;
  children: ReactNode;
  style?: CSSProperties;
}

/** Absolutely positions its child so that its centre sits at (x, y). */
export function Center({x, y, children, style}: CenterProps): ReactElement {
  return (
    <div style={{position: 'absolute', left: Math.round(x), top: Math.round(y), width: 0, height: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', ...style}}>
      <div style={{flexShrink: 0}}>{children}</div>
    </div>
  );
}
