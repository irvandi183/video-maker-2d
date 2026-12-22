import type {ReactElement} from 'react';
import {Composition, Folder} from 'remotion';
import {dimensionsOf} from '../../lib/formats';
import {draftPlaceholder as p, type RecapScene, scene} from '../../lib/recap';
import {recap} from '../../theme/recap';
import {Recap, RECAP_FPS, recapMetadata, type RecapProps} from './Recap';

const WIDE_SCENES: RecapScene[] = [
  scene('w1', 0, 2.5, 'fill', [p('fill: foto grup')], 0),
  scene('w2', 2.5, 5, 'split3', [p('split3: potret 1'), p('potret 2'), p('potret 3')]),
  scene('w3', 5, 7.5, 'bento', [p('bento: potret'), p('lanskap 1'), p('lanskap 2')]),
  scene('w4', 7.5, 10, 'split2', [p('split2: kiri'), p('kanan')]),
];

const TALL_SCENES: RecapScene[] = [
  scene('t1', 0, 2.5, 'fill', [p('fill: klip potret')], 0),
  scene('t2', 2.5, 5, 'stack3', [p('stack3: lanskap 1'), p('lanskap 2'), p('lanskap 3')]),
  scene('t3', 5, 7.5, 'split2', [p('split2: potret 1'), p('potret 2')]),
  scene('t4', 7.5, 10, 'stack2', [p('stack2: lanskap 1'), p('lanskap 2')]),
];

const base: Omit<RecapProps, 'scenes'> = {workDir: '', voFile: null, musicFile: null, musicVolume: 0.3, background: recap.colors.stage};

/** Layout samples with labelled placeholders; real recaps register their own <Composition> in src/projects/index.tsx. */
export function RecapCompositions(): ReactElement {
  return (
    <Folder name="Recap">
      <Composition id="RecapDemo" component={Recap} durationInFrames={300} fps={RECAP_FPS} {...dimensionsOf('landscape')} defaultProps={{...base, scenes: WIDE_SCENES}} calculateMetadata={recapMetadata} />
      <Composition id="RecapDemoReels" component={Recap} durationInFrames={300} fps={RECAP_FPS} {...dimensionsOf('portrait')} defaultProps={{...base, scenes: TALL_SCENES}} calculateMetadata={recapMetadata} />
    </Folder>
  );
}
