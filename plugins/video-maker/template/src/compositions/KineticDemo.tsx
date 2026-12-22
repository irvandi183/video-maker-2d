import type {ReactElement} from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {Sunburst} from '../components/styles/s3-kinetic/Backdrop';
import {Kin} from '../components/styles/s3-kinetic/Kin';
import {ExtrudeText, Kicker, Pill} from '../components/styles/s3-kinetic/Type';
import {sec} from '../lib/timing';
import {kinetic, TONES} from '../theme/s3-kinetic';

const FPS = 30;

/** S3 kinetic-type sample, 9:16: two scenes, stickers inside the Reels safe zone (y 380–900). */
export const KINETIC_DEMO = {width: 1080, height: 1920, fps: FPS, durationInFrames: sec(5, FPS)} as const;

export type KineticDemoProps = {
  kickerLight: string;
  kickerBold: string;
  hero: string;
  offer: string;
  cta: string;
};

const SCENE = sec(2.5, FPS);
const c = kinetic.colors;

function SceneHook({kickerLight, kickerBold, hero, offer}: KineticDemoProps): ReactElement {
  const tone = TONES.intro;
  return (
    <AbsoluteFill>
      <Sunburst tone={tone} />
      <Kin x={540} y={430} enter="rise" exit="whip" duration={SCENE}>
        <Kicker light={kickerLight} bold={kickerBold} size={56} color={tone.text} />
      </Kin>
      <Sequence from={5} layout="none">
        <Kin x={540} y={620} tilt={-4} enter="slam" exit="whip" duration={SCENE - 5}>
          <ExtrudeText size={210} color={c.white} depthColor={tone.deep} outline={tone.text}>{hero}</ExtrudeText>
        </Kin>
      </Sequence>
      <Sequence from={14} layout="none">
        <Kin x={540} y={840} tilt={3} enter="pop" exit="whip" duration={SCENE - 14}>
          <Pill size={52} color={tone.chipText} background={tone.chip}>{offer}</Pill>
        </Kin>
      </Sequence>
    </AbsoluteFill>
  );
}

function SceneCta({cta}: KineticDemoProps): ReactElement {
  const tone = TONES.cta;
  return (
    <AbsoluteFill>
      <Sunburst tone={tone} punch={1} />
      <Kin x={540} y={640} tilt={-3} enter="drop" exit="none" duration={SCENE}>
        <Pill size={78} color={tone.chipText} background={tone.chip}>{cta}</Pill>
      </Kin>
    </AbsoluteFill>
  );
}

export function KineticDemo(props: KineticDemoProps): ReactElement {
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={SCENE}>
        <SceneHook {...props} />
      </Sequence>
      <Sequence from={SCENE} durationInFrames={SCENE}>
        <SceneCta {...props} />
      </Sequence>
    </AbsoluteFill>
  );
}
