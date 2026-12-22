import type {ReactElement} from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {VideoFormat} from '../../lib/formats';
import {ease} from '../../lib/easing';
import {progress} from '../../lib/timing';
import {fonts, fontWeights} from '../../theme/fonts';
import {overlays} from '../../theme/overlays';

export type LowerThirdProps = {
  /** Small line above the value, e.g. "Harga mulai". */
  label: string;
  /** Big line, e.g. "Rp1,2 Miliar". */
  value: string;
  /** Location line with a pin, e.g. "Kecamatan, Kota". */
  location: string;
  accent: string;
  format: VideoFormat;
  durationSec: number;
  background: string;
};

const PIN_PATH = 'M12 2C8.1 2 5 5.1 5 9c0 5.2 7 13 7 13s7-7.8 7-13c0-3.9-3.1-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z';

function Pin({size, color}: {size: number; color: string}): ReactElement {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{display: 'block'}}>
      <path d={PIN_PATH} fill={color} />
    </svg>
  );
}

/** Price + location lower third: pin pops, panel wipes in, lines rise; wipes out at the end. */
export function LowerThird({label, value, location, accent, format, background}: LowerThirdProps): ReactElement {
  const frame = useCurrentFrame();
  const {fps, durationInFrames, width, height} = useVideoConfig();
  const unit = Math.min(width, height) / 1080;
  const exitStart = durationInFrames - 14;
  const pinIn = spring({frame, fps, config: {damping: 11, stiffness: 200}});
  const pinOut = progress(frame, exitStart + 6, 8, ease.inCubic);
  const wipe = progress(frame, 6, 16, ease.outCubic) - progress(frame, exitStart, 10, ease.inCubic);
  const line = (delay: number): number => progress(frame, delay, 12, ease.outCubic);
  const circle = 112 * unit;

  return (
    <AbsoluteFill style={{background}}>
      <div
        style={{
          position: 'absolute',
          left: '6%',
          bottom: format === 'landscape' ? '10%' : '9%',
          display: 'flex',
          alignItems: 'center',
          fontFamily: fonts.display,
          color: overlays.colors.text,
        }}
      >
        <div
          style={{
            width: circle,
            height: circle,
            borderRadius: '50%',
            background: accent,
            display: 'grid',
            placeItems: 'center',
            boxShadow: overlays.shadow,
            transform: `scale(${pinIn * (1 - pinOut)})`,
            zIndex: 1,
          }}
        >
          <Pin size={58 * unit} color="#FFFFFF" />
        </div>
        <div
          style={{
            marginLeft: -circle / 2,
            padding: `${22 * unit}px ${40 * unit}px ${22 * unit}px ${circle / 2 + 28 * unit}px`,
            background: overlays.colors.panel,
            borderRadius: `0 ${overlays.radius.panel * unit}px ${overlays.radius.panel * unit}px 0`,
            boxShadow: overlays.shadow,
            clipPath: `inset(0 ${100 - Math.max(0, wipe) * 100}% 0 0)`,
          }}
        >
          <div style={{overflow: 'hidden'}}>
            <div style={{transform: `translateY(${(1 - line(12)) * 110}%)`, fontSize: 28 * unit, fontWeight: fontWeights.semibold, letterSpacing: '0.12em', textTransform: 'uppercase', color: overlays.colors.textDim}}>
              {label}
            </div>
          </div>
          <div style={{overflow: 'hidden'}}>
            <div style={{transform: `translateY(${(1 - line(15)) * 110}%)`, fontSize: 64 * unit, fontWeight: fontWeights.extrabold, lineHeight: 1.1, color: accent}}>
              {value}
            </div>
          </div>
          <div style={{display: 'flex', alignItems: 'center', gap: 8 * unit, marginTop: 6 * unit, opacity: line(20), transform: `translateY(${(1 - line(20)) * 12 * unit}px)`}}>
            <Pin size={26 * unit} color={accent} />
            <span style={{fontSize: 30 * unit, fontWeight: fontWeights.regular}}>{location}</span>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
