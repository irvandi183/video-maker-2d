import {clip, photo, recapPaths, recapPhotos, type RecapScene, recapShots, scene} from '../../../lib/recap.ts';

/**
 * Example edit module of a recap (copy to src/projects/<slug>/footage.ts). Then:
 *   npm run edit:prep -- --edit src/projects/<slug>/footage.ts
 * and register it in src/projects/index.tsx:
 *   <Composition id="Gathering" component={Recap} width={STAGE.width} height={STAGE.height} fps={RECAP_FPS}
 *     durationInFrames={300} calculateMetadata={recapMetadata}
 *     defaultProps={{scenes: SCENES, workDir: WORK_DIR, voFile: null, musicFile: null, musicVolume: 0.3, background: recap.colors.stage}} />
 * Scene times are seconds of the finished video (= of the narration, when there is one).
 */
export const SOURCE_DIR = 'input/gathering';
export const WORK_DIR = 'footage/gathering';
export const STAGE = {width: 1080, height: 1920};

export const SCENES: readonly RecapScene[] = [
  scene('s1', 0, 2.4, 'fill', [clip('gate', 'video/gate.mp4', 1.5)], 12),
  scene('s2', 2.4, 5, 'stack3', [photo('p01', 'foto/01.jpg'), photo('p02', 'foto/02.jpg'), photo('p03', 'foto/03.jpg', {position: '50% 20%'})]),
  scene('s3', 5, 7.6, 'split2', [clip('talk', 'video/talk.mov', 4), clip('tour', 'video/tour.mov', 0.8, {rate: 0.8})]),
  scene('s4', 7.6, 10, 'fill', [photo('p04', 'foto/grup.jpg')]),
];

export const SHOTS = recapShots(SCENES, STAGE);
export const PHOTOS = recapPhotos(SCENES);
export const {workFile, photoFile} = recapPaths(WORK_DIR);
