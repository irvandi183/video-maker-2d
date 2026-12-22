import type {ReactElement} from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {Camera, DottedTrail, DrawPath, FollowPath, PopIn, SvgLayer} from '../components/motion';
import {Cloud, CloudLayer, Ground, Paper, type CloudSpec} from '../components/scenery';
import {Phone, Plane} from '../components/props';
import {Headline} from '../components/text/Headline';
import {ease} from '../lib/easing';
import {progress} from '../lib/timing';
import {flatTravel} from '../theme/flat-travel';
import {demoConfig, type DemoProps} from './demo-config';
import {DemoSplash} from './DemoSplash';

export const STYLE_DEMO = {fps: 30, width: 1920, height: 1080, durationInFrames: 210} as const;

const BEAT = {
  plane: {start: 0, duration: 150},
  headline: {start: 24},
  swoosh: {start: 70, duration: 30},
  pan: {start: 128, duration: 46},
  phonePop: {start: 122},
  phoneTurn: {start: 148, duration: 24},
} as const;

const PLANE_PATH = 'M -150 820 C 250 820 380 420 720 420 C 1020 420 1080 200 1420 240 C 1700 270 1820 120 2300 60';
const SWOOSH_PATH = 'M 1010 690 C 1180 745 1450 745 1640 680';
const PHONE = {x: 2060, y: 560, width: 300, height: 600} as const;
const PAN_DISTANCE = 380;

const BACK_CLOUDS: readonly CloudSpec[] = [
  {x: 120, y: 150, scale: 0.9},
  {x: 640, y: 80, scale: 0.6},
  {x: 1060, y: 190, scale: 0.8},
  {x: 1520, y: 110, scale: 1},
  {x: 300, y: 450, scale: 0.55},
  {x: 1720, y: 430, scale: 0.6},
  {x: 900, y: 560, scale: 0.45},
];

/** 7s showcase of the core primitives: parallax sky, plane + trail, typewriter headline, pan, phone flip. */
export function StyleDemo({background}: DemoProps): ReactElement {
  const frame = useCurrentFrame();
  const planeT = progress(frame, BEAT.plane.start, BEAT.plane.duration, ease.inOutSine);
  const camX = PAN_DISTANCE * progress(frame, BEAT.pan.start, BEAT.pan.duration, ease.inOutCubic);
  const zoom = interpolate(frame, [0, BEAT.pan.start], [1, 1.04], {extrapolateRight: 'clamp', easing: ease.outCubic});
  const turn = 180 * (1 - progress(frame, BEAT.phoneTurn.start, BEAT.phoneTurn.duration, ease.inOutCubic));
  const swooshT = progress(frame, BEAT.swoosh.start, BEAT.swoosh.duration, ease.outCubic);
  const shadowOpacity = progress(frame, BEAT.phonePop.start, 8);
  const {colors, stroke} = flatTravel;

  return (
    <>
      <Paper color={background} />
      <CloudLayer clouds={BACK_CLOUDS} cameraX={camX} depth={0.4} />
      <Camera x={camX} zoom={zoom}>
        <SvgLayer>
          <Ground />
          <Cloud x={120} y={700} scale={1.1} variant="front" />
          <Cloud x={1250} y={330} scale={0.75} variant="front" />
          <ellipse cx={PHONE.x} cy={PHONE.y + PHONE.height / 2 + 18} rx={150} ry={14} fill={colors.groundShadow} opacity={shadowOpacity} />
          <DrawPath d={SWOOSH_PATH} progress={swooshT} stroke={colors.navy} strokeWidth={stroke.base * 1.5} dash={[9, 9]} />
          <DottedTrail d={PLANE_PATH} head={planeT} color={colors.coral} seed="demo-plane" />
        </SvgLayer>
        <Headline
          top={demoConfig.headlineTop}
          bottom={demoConfig.headlineBottom}
          x={1010}
          y={500}
          sizeTop={54}
          sizeBottom={76}
          delay={BEAT.headline.start}
        />
        <PopIn x={PHONE.x} y={PHONE.y} delay={BEAT.phonePop.start} damping={13}>
          <Phone width={PHONE.width} height={PHONE.height} turn={turn} screen={<DemoSplash width={PHONE.width} />} />
        </PopIn>
        <FollowPath d={PLANE_PATH} progress={planeT}>
          <Plane size={150} />
        </FollowPath>
      </Camera>
    </>
  );
}
