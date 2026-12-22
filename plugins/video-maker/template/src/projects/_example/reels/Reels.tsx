import type {ReactElement} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {SceneWhip, Sunburst} from '../../../components/styles/s3-kinetic/Backdrop';
import {KineticCaptions} from '../../../components/styles/s3-kinetic/Captions';
import {KineticIcon} from '../../../components/styles/s3-kinetic/icons';
import {Kin} from '../../../components/styles/s3-kinetic/Kin';
import {ExtrudeText, Kicker, Pill} from '../../../components/styles/s3-kinetic/Type';
import {countUp} from '../../../lib/counter';
import {ease} from '../../../lib/easing';
import {progress, stagger} from '../../../lib/timing';
import {type SceneTone, TONES} from '../../../theme/s3-kinetic';
import {CAPTIONS, COPY, sceneFrames, type SceneId, SCENES} from './config';

export type ReelsProps = {
  /** Paths inside public/, e.g. "audio/vo.mp3"; null renders without that track. */
  voFile: string | null;
  musicFile: string | null;
  /** Music under speech: about 8–10 dB below the voice. */
  musicVolume: number;
};

const TONE: Record<SceneId, SceneTone> = {hook: TONES.intro, points: TONES.how, offer: TONES.intro, cta: TONES.cta};

/** The hook starts this many frames into its entrance, so the first frame (the cover) already shows the headline. */
const HOOK_PREROLL = 10;

function Hook(): ReactElement {
  const duration = sceneFrames('hook').duration + HOOK_PREROLL;
  const tone = TONE.hook;
  const {hook} = COPY;
  return (
    <Sequence from={-HOOK_PREROLL} layout="none">
      <Kin x={540} y={430} enter="rise" exit="whip" duration={duration}>
        <Kicker light={hook.light} bold={hook.bold} size={64} color={tone.text} />
      </Kin>
      <Kin x={540} y={630} tilt={-4} enter="slam" exit="whip" duration={duration}>
        <ExtrudeText size={210} color={TONES.how.text} depthColor={tone.deep} outline={tone.text}>{hook.hero}</ExtrudeText>
      </Kin>
      <Sequence from={30} layout="none">
        <Kin x={540} y={850} tilt={3} enter="pop" exit="whip" duration={duration - 30}>
          <Pill size={54} color={tone.chipText} background={tone.chip}>{hook.chip}</Pill>
        </Kin>
      </Sequence>
    </Sequence>
  );
}

const ROW = {first: 6, step: 36, y: 460, gap: 190} as const;

function Points(): ReactElement {
  const {duration} = sceneFrames('points');
  const tone = TONE.points;
  return (
    <>
      {COPY.points.map((point, i) => {
        const from = stagger(i, ROW.step, ROW.first);
        return (
          <Sequence key={point.text} from={from} layout="none">
            <Kin x={540} y={ROW.y + i * ROW.gap} tilt={i % 2 ? 2 : -2} enter="pop" exit="whip" duration={duration - from}>
              <Pill size={66} color={tone.chipText} background={tone.chip}>
                <span style={{display: 'inline-flex', alignItems: 'center', gap: 26}}>
                  <KineticIcon name={point.icon} size={76} color={tone.chipText} />
                  {point.text}
                </span>
              </Pill>
            </Kin>
          </Sequence>
        );
      })}
    </>
  );
}

function Offer(): ReactElement {
  const frame = useCurrentFrame();
  const {duration} = sceneFrames('offer');
  const tone = TONE.offer;
  const {offer} = COPY;
  return (
    <>
      <Kin x={540} y={420} enter="rise" exit="whip" duration={duration}>
        <Kicker light={offer.light} bold={offer.bold} size={64} color={tone.text} />
      </Kin>
      <Kin x={540} y={660} tilt={-3} enter="slam" exit="whip" duration={duration}>
        <ExtrudeText size={380} color={TONES.how.text} depthColor={tone.deep} outline={tone.text}>{countUp(0, offer.value, progress(frame, 4, 20, ease.outCubic))}</ExtrudeText>
      </Kin>
      <Sequence from={16} layout="none">
        <Kin x={540} y={930} tilt={3} enter="pop" exit="whip" duration={duration - 16}>
          <Pill size={84} color={tone.chipText} background={tone.chip}>{offer.unit}</Pill>
        </Kin>
      </Sequence>
    </>
  );
}

function Cta(): ReactElement {
  const {duration} = sceneFrames('cta');
  const tone = TONE.cta;
  return (
    <>
      <Kin x={540} y={560} tilt={-3} enter="drop" exit="none" duration={duration}>
        <Pill size={80} color={tone.chipText} background={tone.chip}>{COPY.cta}</Pill>
      </Kin>
      <Sequence from={14} layout="none">
        <Kin x={540} y={780} enter="rise" exit="none" duration={duration - 14}>
          <Kicker light="di" bold={COPY.brand} size={58} color={tone.text} />
        </Kin>
      </Sequence>
    </>
  );
}

const SCENE_VIEW: Record<SceneId, () => ReactElement> = {hook: Hook, points: Points, offer: Offer, cta: Cta};

const toneAt = (frame: number): SceneTone => {
  const current = SCENES.filter((s) => frame >= sceneFrames(s.id).from).at(-1) ?? SCENES[0];
  return TONE[current.id];
};

/** Complete S3 Reels (hook → points → offer → CTA) with captions: the starting point for a new vertical video. */
export function ReelsExample({voFile, musicFile, musicVolume}: ReelsProps): ReactElement {
  return (
    <AbsoluteFill>
      {SCENES.map(({id}) => {
        const {from, duration} = sceneFrames(id);
        const View = SCENE_VIEW[id];
        return (
          <Sequence key={id} name={id} from={from} durationInFrames={duration}>
            <Sunburst tone={TONE[id]} />
            <View />
          </Sequence>
        );
      })}
      {SCENES.slice(1).map(({id}) => (
        <SceneWhip key={id} at={sceneFrames(id).from} to={TONE[id]} accent={TONE[id].chip} />
      ))}
      <KineticCaptions chunks={CAPTIONS} toneAt={toneAt} />
      {voFile ? <Audio src={staticFile(voFile)} /> : null}
      {musicFile ? <Audio src={staticFile(musicFile)} volume={musicVolume} loop /> : null}
    </AbsoluteFill>
  );
}
