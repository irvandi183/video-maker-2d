import type {ReactElement} from 'react';
import {Composition, Folder, type CalculateMetadataFunction} from 'remotion';
import {captionsEndMs} from '../../lib/captions';
import {dimensionsOf, framesFor, type VideoFormat} from '../../lib/formats';
import {overlays} from '../../theme/overlays';
import {CaptionsOverlay, type CaptionsProps} from './CaptionsOverlay';
import {LowerThird, type LowerThirdProps} from './LowerThird';
import {TitleCard, type TitleCardProps} from './TitleCard';

const FPS = 30;

/** Duration from `durationSec`, size from `format` — shared by fixed-length overlay templates. */
function timedMetadata<P extends {durationSec: number; format: VideoFormat}>(): CalculateMetadataFunction<P> {
  return ({props}) => ({durationInFrames: framesFor(props.durationSec, FPS), ...dimensionsOf(props.format)});
}

const captionsMetadata: CalculateMetadataFunction<CaptionsProps> = ({props}) => ({
  durationInFrames: framesFor((captionsEndMs(props.captions) + 600) / 1000, FPS),
  ...dimensionsOf(props.format),
});

const TITLE_DEFAULTS: TitleCardProps = {
  kicker: 'Menu baru',
  title: 'Kopi susu gula aren sudah ada',
  subtitle: 'Mulai 15 ribuan di semua cabang',
  accent: overlays.colors.accent,
  format: 'portrait',
  position: 'top',
  durationSec: 4,
  panel: true,
  background: 'transparent',
};

const LOWER_THIRD_DEFAULTS: LowerThirdProps = {
  label: 'Harga mulai',
  value: 'Rp15.000',
  location: 'Nama Jalan, Kota',
  accent: overlays.colors.accent,
  format: 'portrait',
  durationSec: 4,
  background: 'transparent',
};

const CAPTIONS_DEFAULTS: CaptionsProps = {
  captions: [
    {text: 'Menu', startMs: 0, endMs: 400, timestampMs: 200, confidence: 1},
    {text: ' baru', startMs: 400, endMs: 650, timestampMs: 525, confidence: 1},
    {text: ' datang', startMs: 650, endMs: 1100, timestampMs: 875, confidence: 1},
  ],
  format: 'portrait',
  accent: overlays.colors.accent,
  uppercase: true,
  background: 'transparent',
  combineMs: 900,
};

/** Simple overlay templates. Each renders with alpha for CapCut (see render-export skill). */
export function OverlayCompositions(): ReactElement {
  return (
    <Folder name="Overlays">
      <Composition id="TitleCard" component={TitleCard} fps={FPS} width={1080} height={1920} durationInFrames={120} defaultProps={TITLE_DEFAULTS} calculateMetadata={timedMetadata<TitleCardProps>()} />
      <Composition id="LowerThird" component={LowerThird} fps={FPS} width={1080} height={1920} durationInFrames={120} defaultProps={LOWER_THIRD_DEFAULTS} calculateMetadata={timedMetadata<LowerThirdProps>()} />
      <Composition id="Captions" component={CaptionsOverlay} fps={FPS} width={1080} height={1920} durationInFrames={60} defaultProps={CAPTIONS_DEFAULTS} calculateMetadata={captionsMetadata} />
    </Folder>
  );
}
