import type {ReactElement} from 'react';
import {AbsoluteFill, Audio, OffthreadVideo, staticFile} from 'remotion';
import {CalloutCard, EndButton, Headline, MiniatureCaptions, StepTitle} from '../../../components/styles/s8-miniature/Labels';
import {anchorAt} from '../../../lib/anchors';
import {miniature} from '../../../theme/s8-miniature';
import {ANCHORS, at, CAPTIONS, CARDS, COPY, LAYOUT, NIGHT_FROM, SIZE, STEPS} from './config';

export type Explainer3dProps = {
  /** Film made with `npm run blender -- film`, inside public/; null shows an empty backdrop so labels can be checked. */
  filmFile: string | null;
  /** Paths inside public/; null renders without that track. */
  voFile: string | null;
  musicFile: string | null;
  /** Music under speech: about 8–10 dB below the voice. */
  musicVolume: number;
};

/** S8 example: a film from Blender with labels that follow the objects. */
export function Explainer3d({filmFile, voFile, musicFile, musicVolume}: Explainer3dProps): ReactElement {
  return (
    <AbsoluteFill style={{backgroundColor: miniature.colors.backdrop}}>
      {filmFile ? <OffthreadVideo src={staticFile(filmFile)} muted style={SIZE} /> : null}
      <Headline still {...COPY.hook} y={LAYOUT.header} from={0} to={at('buka', -0.1)} />
      {CARDS.map(({anchor, ...card}) => (
        <CalloutCard key={anchor} {...card} target={(frame) => anchorAt(ANCHORS, anchor, frame)} />
      ))}
      {STEPS.map((step) => (
        <StepTitle key={step.n} {...step} y={LAYOUT.header} nightFrom={NIGHT_FROM} />
      ))}
      <EndButton label={COPY.button} from={at('jadi', 0.6)} y={LAYOUT.button} />
      <MiniatureCaptions chunks={CAPTIONS} y={LAYOUT.caption} />
      {voFile ? <Audio src={staticFile(voFile)} /> : null}
      {musicFile ? <Audio src={staticFile(musicFile)} volume={musicVolume} /> : null}
    </AbsoluteFill>
  );
}
