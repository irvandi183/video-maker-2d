import type {ReactElement, ReactNode} from 'react';
import {flatTravel} from '../../theme/flat-travel';

interface PhoneProps {
  width: number;
  height: number;
  /** Y-axis turn in degrees: 0 = front, 90 = edge-on, 180 = back. */
  turn?: number;
  /** Screen content, laid out at full (unsquashed) screen size. */
  screen?: ReactNode;
  strokeWidth?: number;
}

const {colors} = flatTravel;
const SCREEN_INSET = {side: 0.045, top: 0.13, bottom: 0.12} as const;
const MIN_EDGE = 0.06;

function frontWidthFactor(turn: number): {squash: number; isFront: boolean} {
  const cos = Math.cos((turn * Math.PI) / 180);
  return {squash: Math.max(Math.abs(cos), MIN_EDGE), isFront: cos >= 0};
}

/**
 * Flat phone mockup. Turning squashes the body width while keeping the outline thickness,
 * which reads as a 3D flip in flat style. Past 90° the blank back (camera ring) shows.
 */
export function Phone({width, height, turn = 0, screen, strokeWidth = 4}: PhoneProps): ReactElement {
  const {squash, isFront} = frontWidthFactor(turn);
  const bodyWidth = width * squash;
  const radiusX = width * 0.12 * Math.max(squash, 0.3);
  const screenWidth = width * (1 - SCREEN_INSET.side * 2);
  return (
    <div style={{position: 'relative', width, height}}>
      <div
        style={{
          position: 'absolute',
          left: (width - bodyWidth) / 2,
          top: 0,
          width: bodyWidth,
          height,
          boxSizing: 'border-box',
          border: `${strokeWidth}px solid ${colors.navy}`,
          borderRadius: `${radiusX}px / ${width * 0.12}px`,
          background: colors.phoneBody,
          overflow: 'hidden',
        }}
      >
        {isFront ? (
          <>
            <CameraDots squash={squash} width={width} height={height} />
            <div
              style={{
                position: 'absolute',
                left: width * SCREEN_INSET.side * squash,
                right: width * SCREEN_INSET.side * squash,
                top: height * SCREEN_INSET.top,
                bottom: height * SCREEN_INSET.bottom,
                border: `${strokeWidth * 0.5}px solid ${colors.navy}`,
                overflow: 'hidden',
                background: colors.white,
              }}
            >
              <div style={{width: screenWidth, height: '100%', transform: `scaleX(${squash})`, transformOrigin: '0 0'}}>
                {screen}
              </div>
            </div>
            <div
              style={{
                position: 'absolute',
                left: '50%',
                bottom: height * 0.035,
                width: width * 0.3 * squash,
                height: height * 0.028,
                transform: 'translateX(-50%)',
                border: `${strokeWidth * 0.7}px solid ${colors.navy}`,
                borderRadius: 999,
              }}
            />
          </>
        ) : (
          <div
            style={{
              position: 'absolute',
              left: width * 0.1 * squash,
              top: height * 0.04,
              width: width * 0.1 * squash,
              height: width * 0.1,
              border: `${strokeWidth * 0.7}px solid ${colors.navy}`,
              borderRadius: 999,
            }}
          />
        )}
      </div>
    </div>
  );
}

interface CameraDotsProps {
  squash: number;
  width: number;
  height: number;
}

function CameraDots({squash, width, height}: CameraDotsProps): ReactElement {
  const size = width * 0.045;
  return (
    <div
      style={{
        position: 'absolute',
        left: '50%',
        top: height * 0.045,
        display: 'flex',
        gap: width * 0.12 * squash,
        transform: 'translateX(-50%)',
      }}
    >
      {[0.8, 1, 0.8].map((k, i) => (
        <div
          key={`dot-${i}`}
          style={{
            width: size * k * squash,
            height: size * k,
            borderRadius: 999,
            border: `${Math.max(1.5, size * 0.28)}px solid ${colors.navy}`,
            boxSizing: 'border-box',
          }}
        />
      ))}
    </div>
  );
}
