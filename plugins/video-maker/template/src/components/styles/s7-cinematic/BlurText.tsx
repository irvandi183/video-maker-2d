import {createContext, useContext, type CSSProperties, type ReactElement, type ReactNode} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ease} from '../../../lib/easing';
import {progress} from '../../../lib/timing';
import {s7, TYPE_VARIANTS, type TypeVariant, type WordRole} from '../../../theme/s7-cinematic';

/** Frames a word takes to come into focus, and to blur away (reference: ±5–7 frames). */
const ENTER = 8;
const EXIT = 7;

export interface BlurWord {
  text: string;
  /** Local frame the word starts to appear (usually the VO word start minus 2–3 frames). */
  at: number;
  /** Gold key word. */
  accent?: boolean;
  /** White key word (bold in the bolder variants). */
  strong?: boolean;
}

const TypeContext = createContext<TypeVariant>('v1');

/** Picks the typography treatment for every S7 title below it (TYPE_VARIANTS in the theme). */
export function TypeVariantProvider({variant, children}: {variant: TypeVariant; children: ReactNode}): ReactElement {
  return <TypeContext.Provider value={variant}>{children}</TypeContext.Provider>;
}

export function useTypeVariant(): TypeVariant {
  return useContext(TypeContext);
}

export function roleOf(w: {accent?: boolean; strong?: boolean}): WordRole {
  if (w.accent) {
    return 'accent';
  }
  return w.strong ? 'strong' : 'base';
}

const FILL_COLOR = {outlineGold: s7.colors.goldLight, outlineInk: s7.colors.ink} as const;

/**
 * CSS for one word in `role` under `variant`. `lineWeight` keeps the per-line weights of the plain variant.
 * Gradient text needs right padding in italic, or the slanted glyph end is clipped by background-clip.
 */
export function wordCss(variant: TypeVariant, role: WordRole, size: number, lineWeight?: number): CSSProperties {
  const l = TYPE_VARIANTS[variant].roles[role];
  const px = size * l.scale;
  const weight = variant === 'v1' && lineWeight !== undefined && role !== 'big' ? lineWeight : l.weight;
  const base: CSSProperties = {
    display: 'inline-block',
    fontFamily: l.family === 'serif' ? s7.fonts.serif : s7.fonts.sans,
    fontSize: px,
    fontWeight: weight,
    fontStyle: l.italic ? 'italic' : 'normal',
    letterSpacing: `${l.tracking}em`,
    lineHeight: 1.15,
    paddingBottom: px * 0.08,
    paddingRight: l.italic ? px * 0.08 : 0,
    marginRight: l.italic ? -px * 0.08 : 0,
    whiteSpace: 'pre',
  };
  if (l.fill === 'outlineGold' || l.fill === 'outlineInk') {
    return {...base, color: 'transparent', WebkitTextStroke: `${Math.max(2, px * 0.026).toFixed(2)}px ${FILL_COLOR[l.fill]}`};
  }
  return {
    ...base,
    backgroundImage: l.fill === 'gold' ? s7.gradients.goldText : s7.gradients.inkText,
    WebkitBackgroundClip: 'text',
    backgroundClip: 'text',
    color: 'transparent',
  };
}

/** Shared enter/exit look: blur + slide from the right, out with blur + slide to the left. */
export function blurIn(frame: number, at: number, exitAt: number | undefined, travel = 34): CSSProperties {
  const p = progress(frame, at, ENTER, ease.outCubic);
  const q = exitAt === undefined ? 0 : progress(frame, exitAt, EXIT, ease.inCubic);
  const blur = (1 - p) * 16 + q * 18;
  const x = (1 - p) * travel - q * travel * 1.4;
  return {
    opacity: p * (1 - q),
    filter: blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : undefined,
    transform: `translateX(${x.toFixed(2)}px)`,
  };
}

export interface BlurLineProps {
  words: readonly BlurWord[];
  /** Local frame the whole line starts to blur out. */
  exitAt?: number;
  size?: number;
  weight?: number;
  /** Vertical centre offset from the middle of the frame (px). */
  dy?: number;
}

/** One centred line of words that come into focus one by one (reference beats 0–3 s, 7–9 s, …). */
export function BlurLine({words, exitAt, size = 76, weight = 500, dy = 0}: BlurLineProps): ReactElement {
  const frame = useCurrentFrame();
  const variant = useTypeVariant();
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', transform: `translateY(${dy}px)`}}>
      <div style={{display: 'flex', gap: size * 0.26, alignItems: 'baseline'}}>
        {words.map((w, i) => (
          <span key={`${w.text}-${i}`} style={{...wordCss(variant, roleOf(w), size, weight), ...blurIn(frame, w.at, exitAt)}}>
            {w.text}
          </span>
        ))}
      </div>
    </AbsoluteFill>
  );
}

export interface BlurStackProps {
  /** Lines of words, left-aligned. */
  lines: ReadonlyArray<readonly BlurWord[]>;
  x: number;
  /** Top of the first line. */
  y: number;
  exitAt?: number;
  size?: number;
  weight?: number;
  lineHeight?: number;
}

/** Left-aligned multi-line title beside a UI mock (feature beats). */
export function BlurStack({lines, x, y, exitAt, size = 72, weight = 500, lineHeight = 1.12}: BlurStackProps): ReactElement {
  const frame = useCurrentFrame();
  const variant = useTypeVariant();
  return (
    <div style={{position: 'absolute', left: x, top: y, display: 'flex', flexDirection: 'column', gap: size * (lineHeight - 1.05)}}>
      {lines.map((line, li) => (
        <div key={li} style={{display: 'flex', gap: size * 0.24, alignItems: 'baseline'}}>
          {line.map((w, i) => (
            <span key={`${w.text}-${i}`} style={{...wordCss(variant, roleOf(w), size, weight), ...blurIn(frame, w.at, exitAt, 26)}}>
              {w.text}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

export interface SectionLabelProps {
  text: string;
  at: number;
  exitAt?: number;
  x: number;
  y: number;
}

/** Small gold mono label with a rule, above a feature title ("01 — Request"). */
export function SectionLabel({text, at, exitAt, x, y}: SectionLabelProps): ReactElement {
  const frame = useCurrentFrame();
  const line = progress(frame, at, 14, ease.outCubic);
  return (
    <div style={{position: 'absolute', left: x, top: y, display: 'flex', alignItems: 'center', gap: 18, ...blurIn(frame, at, exitAt, 18)}}>
      <div style={{width: 46 * line, height: 2, background: s7.colors.gold}} />
      <span style={{fontFamily: s7.fonts.mono, fontSize: 24, letterSpacing: '0.18em', color: s7.colors.goldLight, textTransform: 'uppercase'}}>{text}</span>
    </div>
  );
}

export interface BigWordProps {
  text: string;
  at: number;
  exitAt?: number;
  size?: number;
  /** Reference "Instantly": the word swings in from a 3D tilt. */
  tilt?: boolean;
  dy?: number;
}

/** A single large word that lands from a strong blur and a slight zoom ("Meet", "Finally", "Again"). */
export function BigWord({text, at, exitAt, size = 190, tilt, dy = 0}: BigWordProps): ReactElement {
  const frame = useCurrentFrame();
  const variant = useTypeVariant();
  const p = progress(frame, at, 12, ease.outCubic);
  const q = exitAt === undefined ? 0 : progress(frame, exitAt, EXIT, ease.inCubic);
  const blur = (1 - p) * 34 + q * 24;
  const scale = 1.22 - 0.22 * p + 0.06 * q;
  const rot = tilt ? (1 - p) * 38 : 0;
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', perspective: 1400, transform: `translateY(${dy}px)`}}>
      <span
        style={{
          ...wordCss(variant, 'big', size),
          opacity: p * (1 - q),
          filter: blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : undefined,
          transform: `rotateY(${rot.toFixed(2)}deg) scale(${scale.toFixed(4)})`,
        }}
      >
        {text}
      </span>
    </AbsoluteFill>
  );
}
