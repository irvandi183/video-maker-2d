import type {ReactElement} from 'react';
import {AbsoluteFill, Audio, type CalculateMetadataFunction, Sequence, staticFile, useVideoConfig} from 'remotion';
import {placeShots} from '../../lib/edit-list';
import {recapEnd, type RecapScene} from '../../lib/recap';
import {SceneView} from './SceneView';

export const RECAP_FPS = 30;

export type RecapProps = {
  scenes: readonly RecapScene[];
  /** Folder under public/ holding the working copies (WORK_DIR of the project's footage.ts). */
  workDir: string;
  /** Narration under public/, or null. The scene times are its seconds. */
  voFile: string | null;
  /** Backsound under public/, or null when the music is added in CapCut. */
  musicFile: string | null;
  /** 0–1 gain of the backsound (0.3 ≈ −10 dB, a start for music under a voice). */
  musicVolume: number;
  background: string;
};

/** Photos and clips of an event cut into one video, from a scene list (src/lib/recap.ts). */
export function Recap({scenes, workDir, voFile, musicFile, musicVolume, background}: RecapProps): ReactElement {
  const {fps} = useVideoConfig();
  const placed = placeShots(scenes, 0, fps);
  return (
    <AbsoluteFill style={{background}}>
      {scenes.map((s, i) => (
        <Sequence key={s.id} from={placed[i].from} durationInFrames={placed[i].durationInFrames} name={s.id}>
          <SceneView scene={s} placed={placed[i]} workDir={workDir} />
        </Sequence>
      ))}
      {voFile ? <Audio src={staticFile(voFile)} /> : null}
      {musicFile ? <Audio src={staticFile(musicFile)} volume={musicVolume} /> : null}
    </AbsoluteFill>
  );
}

/** The video is as long as its scene list. */
export const recapMetadata: CalculateMetadataFunction<RecapProps> = ({props}) => ({
  durationInFrames: Math.round(recapEnd(props.scenes) * RECAP_FPS),
});
