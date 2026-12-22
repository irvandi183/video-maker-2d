import type {CSSProperties, ReactElement} from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {VideoFormat} from '../../lib/formats';
import {ease} from '../../lib/easing';
import {progress} from '../../lib/timing';
import {fonts, fontWeights} from '../../theme/fonts';
import {overlays} from '../../theme/overlays';

export type TitleCardProps = {
  kicker: string;
  title: string;
  subtitle: string;
  accent: string;
  format: VideoFormat;
  position: 'top' | 'center' | 'bottom';
  durationSec: number;
  /** Dark panel behind the text for readability on busy footage. */
  panel: boolean;
  background: string;
};

const POSITION: Record<TitleCardProps['position'], CSSProperties> = {
  top: {top: '12%'},
  center: {top: '50%', transform: 'translateY(-50%)'},
  bottom: {bottom: '20%'},
};

interface MaskedProps {
  children: string;
  frame: number;
  delay: number;
  fps: number;
}

/** Word that rises out of an invisible mask with a soft overshoot. */
function MaskedWord({children, frame, delay, fps}: MaskedProps): ReactElement {
  const s = spring({frame: frame - delay, fps, config: {damping: 13, stiffness: 160}});
  return (
    <span style={{display: 'inline-block', overflow: 'hidden', verticalAlign: 'bottom', paddingBottom: '0.08em'}}>
      <span style={{display: 'inline-block', transform: `translateY(${(1 - s) * 115}%)`}}>{children}</span>
    </span>
  );
}

/** Headline graphic: panel wipe, accent bar, kicker, word-by-word title, subtitle, clean exit. */
export function TitleCard({kicker, title, subtitle, accent, format, position, panel, background}: TitleCardProps): ReactElement {
  const frame = useCurrentFrame();
  const {fps, durationInFrames, width, height} = useVideoConfig();
  const unit = Math.min(width, height) / 1080;
  const words = title.split(/\s+/).filter(Boolean);
  const titleStart = 12;
  const subtitleStart = titleStart + words.length * 3 + 4;
  const panelT = progress(frame, 0, 16, ease.outCubic);
  const barT = progress(frame, 6, 12, ease.outCubic);
  const kickerT = progress(frame, 8, 12, ease.outCubic);
  const subT = progress(frame, subtitleStart, 12, ease.outCubic);
  const exitT = progress(frame, durationInFrames - 14, 12, ease.inCubic);
  const maxWidth = format === 'landscape' ? '62%' : '84%';

  return (
    <AbsoluteFill style={{background}}>
      <div
        style={{
          position: 'absolute',
          left: '8%',
          maxWidth,
          ...POSITION[position],
          opacity: 1 - exitT,
          translate: `0 ${-40 * exitT * unit}px`,
        }}
      >
        <div
          style={{
            padding: panel ? `${34 * unit}px ${42 * unit}px` : 0,
            borderRadius: overlays.radius.panel * unit,
            background: panel ? overlays.colors.panel : 'transparent',
            boxShadow: panel ? overlays.shadow : 'none',
            clipPath: `inset(0 ${100 - panelT * 100}% 0 0 round ${overlays.radius.panel * unit}px)`,
            fontFamily: fonts.display,
            color: overlays.colors.text,
          }}
        >
          <div style={{display: 'flex', alignItems: 'center', gap: 16 * unit, marginBottom: 14 * unit}}>
            <div style={{width: 64 * unit, height: 8 * unit, borderRadius: 99, background: accent, transform: `scaleX(${barT})`, transformOrigin: 'left'}} />
            <div style={{overflow: 'hidden'}}>
              <div
                style={{
                  transform: `translateY(${(1 - kickerT) * 110}%)`,
                  fontWeight: fontWeights.semibold,
                  fontSize: 32 * unit,
                  letterSpacing: '0.16em',
                  textTransform: 'uppercase',
                  color: accent,
                }}
              >
                {kicker}
              </div>
            </div>
          </div>
          <div style={{fontWeight: fontWeights.extrabold, fontSize: 92 * unit, lineHeight: 1.04, letterSpacing: '-0.01em'}}>
            {words.map((word, i) => (
              <span key={`${word}-${i}`}>
                <MaskedWord frame={frame} delay={titleStart + i * 3} fps={fps}>
                  {word}
                </MaskedWord>{' '}
              </span>
            ))}
          </div>
          {subtitle ? (
            <div
              style={{
                marginTop: 18 * unit,
                fontWeight: fontWeights.regular,
                fontSize: 38 * unit,
                color: overlays.colors.textDim,
                opacity: subT,
                transform: `translateY(${(1 - subT) * 16 * unit}px)`,
              }}
            >
              {subtitle}
            </div>
          ) : null}
        </div>
      </div>
    </AbsoluteFill>
  );
}
