import type {ReactElement} from 'react';
import {useCurrentFrame} from 'remotion';
import {DottedTrail, DrawPath, FollowPath, SvgLayer} from '../components/motion';
import {Paper} from '../components/scenery';
import {Plane} from '../components/props';
import {Headline} from '../components/text/Headline';
import {ease} from '../lib/easing';
import {progress} from '../lib/timing';
import {flatTravel} from '../theme/flat-travel';
import {demoConfig, type DemoProps} from './demo-config';

export const OVERLAY_DEMO = {fps: 30, width: 1920, height: 1080, durationInFrames: 120} as const;

const PLANE_PATH = 'M -150 760 C 400 760 500 300 960 300 C 1400 300 1500 680 2100 620';
const UNDERLINE_PATH = 'M 620 650 C 800 690 1120 690 1300 650';

/** Lower-third style overlay meant to sit on top of footage (render with alpha). */
export function OverlayDemo({background}: DemoProps): ReactElement {
  const frame = useCurrentFrame();
  const planeT = progress(frame, 0, 110, ease.inOutSine);
  const underlineT = progress(frame, 40, 30, ease.outCubic);
  const {colors, stroke} = flatTravel;
  return (
    <>
      <Paper color={background} />
      <SvgLayer>
        <DottedTrail d={PLANE_PATH} head={planeT} color={colors.coral} seed="overlay-plane" />
        <DrawPath d={UNDERLINE_PATH} progress={underlineT} stroke={colors.navy} strokeWidth={stroke.base * 1.5} dash={[9, 9]} />
      </SvgLayer>
      <Headline
        top={demoConfig.headlineTop}
        bottom={demoConfig.headlineBottom}
        x={960}
        y={470}
        align="center"
        sizeTop={54}
        sizeBottom={76}
        delay={10}
      />
      <FollowPath d={PLANE_PATH} progress={planeT}>
        <Plane size={150} />
      </FollowPath>
    </>
  );
}
