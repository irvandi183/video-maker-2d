import type {ReactElement} from 'react';
import {Composition, Folder} from 'remotion';
import {CinematicDemo, CINEMATIC_DEMO, type CinematicDemoProps} from './compositions/CinematicDemo';
import {KineticDemo, KINETIC_DEMO, type KineticDemoProps} from './compositions/KineticDemo';
import {OverlayDemo, OVERLAY_DEMO} from './compositions/OverlayDemo';
import {StyleDemo, STYLE_DEMO} from './compositions/StyleDemo';
import {ProjectCompositions} from './projects';
import * as film from './projects/_example/explainer-3d/config';
import {Explainer3d} from './projects/_example/explainer-3d/Explainer3d';
import {DURATION, FPS, SIZE} from './projects/_example/reels/config';
import {ReelsExample} from './projects/_example/reels/Reels';
import {OverlayCompositions} from './templates/overlays';
import {PromoCompositions} from './templates/promo';
import {RecapCompositions} from './templates/recap';
import {flatTravel} from './theme/flat-travel';

const KINETIC_DEFAULTS: KineticDemoProps = {
  kickerLight: 'Menu baru',
  kickerBold: 'sudah ada',
  hero: 'PROMO',
  offer: 'Mulai 15 ribuan',
  cta: 'Coba hari ini!',
};

const CINEMATIC_DEFAULTS: CinematicDemoProps = {
  label: '01 — Fitur',
  line1: 'Satu aplikasi',
  line2: 'semua beres',
  bigWord: 'Praktis.',
};

/**
 * Registry of all compositions. Templates register in src/templates/<set>/index.tsx and projects in
 * src/projects/index.tsx, so new work never has to edit this file.
 */
export function RemotionRoot(): ReactElement {
  return (
    <>
      <ProjectCompositions />
      <PromoCompositions />
      <OverlayCompositions />
      <RecapCompositions />
      <Folder name="Demos">
        <Composition id="StyleDemo" component={StyleDemo} durationInFrames={STYLE_DEMO.durationInFrames} fps={STYLE_DEMO.fps} width={STYLE_DEMO.width} height={STYLE_DEMO.height} defaultProps={{background: flatTravel.colors.paper}} />
        <Composition id="OverlayDemo" component={OverlayDemo} durationInFrames={OVERLAY_DEMO.durationInFrames} fps={OVERLAY_DEMO.fps} width={OVERLAY_DEMO.width} height={OVERLAY_DEMO.height} defaultProps={{background: 'transparent'}} />
        <Composition id="KineticDemo" component={KineticDemo} durationInFrames={KINETIC_DEMO.durationInFrames} fps={KINETIC_DEMO.fps} width={KINETIC_DEMO.width} height={KINETIC_DEMO.height} defaultProps={KINETIC_DEFAULTS} />
        <Composition id="CinematicDemo" component={CinematicDemo} durationInFrames={CINEMATIC_DEMO.durationInFrames} fps={CINEMATIC_DEMO.fps} width={CINEMATIC_DEMO.width} height={CINEMATIC_DEMO.height} defaultProps={CINEMATIC_DEFAULTS} />
        <Composition id="ReelsExample" component={ReelsExample} durationInFrames={DURATION} fps={FPS} {...SIZE} defaultProps={{voFile: null, musicFile: null, musicVolume: 0.3}} />
        <Composition id="Explainer3dExample" component={Explainer3d} durationInFrames={film.DURATION} fps={film.FPS} {...film.SIZE} defaultProps={{filmFile: null, voFile: null, musicFile: null, musicVolume: 0.3}} />
      </Folder>
    </>
  );
}
