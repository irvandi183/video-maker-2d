import type {ReactElement} from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {BigWord, BlurStack, SectionLabel, type BlurWord} from '../components/styles/s7-cinematic/BlurText';
import {LightField} from '../components/styles/s7-cinematic/LightField';
import {sec} from '../lib/timing';
import {s7} from '../theme/s7-cinematic';

const FPS = 30;

/** S7 dark cinematic sample, 16:9: a feature beat (label + blur-in title) then one big word. */
export const CINEMATIC_DEMO = {width: 1920, height: 1080, fps: FPS, durationInFrames: sec(6, FPS)} as const;

export type CinematicDemoProps = {
  label: string;
  line1: string;
  line2: string;
  bigWord: string;
};

const FEATURE = sec(3.4, FPS);

/** Words appear one by one, 5 frames apart (normally from the VO word timestamps). */
function words(text: string, startAt: number, accentLast: boolean): BlurWord[] {
  const list = text.split(' ');
  return list.map((w, i) => ({text: w, at: startAt + i * 5, accent: accentLast && i === list.length - 1}));
}

export function CinematicDemo({label, line1, line2, bigWord}: CinematicDemoProps): ReactElement {
  const firstLine = words(line1, 12, false);
  const secondLine = words(line2, 12 + firstLine.length * 5 + 6, true);
  return (
    <AbsoluteFill style={{background: s7.colors.bg}}>
      <LightField variant="sweep" tone="gold" />
      <Sequence durationInFrames={FEATURE}>
        <SectionLabel text={label} at={4} exitAt={FEATURE - 12} x={160} y={360} />
        <BlurStack lines={[firstLine, secondLine]} x={160} y={420} exitAt={FEATURE - 12} size={84} />
      </Sequence>
      <Sequence from={FEATURE}>
        <BigWord text={bigWord} at={4} size={200} />
      </Sequence>
    </AbsoluteFill>
  );
}
