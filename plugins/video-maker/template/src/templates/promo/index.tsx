import type {ReactElement} from 'react';
import {Composition, Folder, type CalculateMetadataFunction} from 'remotion';
import {dimensionsOf, framesFor, type VideoFormat} from '../../lib/formats';
import '../../theme/display-font';
import * as D from './defaults';
import {DiagonalSplit, type DiagonalSplitProps} from './DiagonalSplit';
import {LocationPin, type LocationPinProps} from './LocationPin';
import {MosaicGrid, type MosaicGridProps} from './MosaicGrid';
import {PolaroidStack, type PolaroidStackProps} from './PolaroidStack';
import {PriceTag, type PriceTagProps} from './PriceTag';
import {QuestionHook, type QuestionHookProps} from './QuestionHook';
import {SlashBar, type SlashBarProps} from './SlashBar';
import {SpecChips, type SpecChipsProps} from './SpecChips';
import {StickerTitle, type StickerTitleProps} from './StickerTitle';
import {TriPanel, type TriPanelProps} from './TriPanel';
import {TypeCards, type TypeCardsProps} from './TypeCards';

const FPS = 30;

type Timed = {durationSec: number; format: VideoFormat};

/** Duration from `durationSec`, size from `format`. */
function timedMetadata<P extends Timed>(): CalculateMetadataFunction<P> {
  return ({props}) => ({durationInFrames: framesFor(props.durationSec, FPS), ...dimensionsOf(props.format)});
}

/**
 * Promo templates: titles and lower thirds (alpha .mov
 * overlays) and layouts (opaque MP4 with footage inside). Root.tsx only imports this component.
 */
export function PromoCompositions(): ReactElement {
  return (
    <Folder name="Promo">
      <Folder name="Titles">
        <Composition id="PromoStickerTitle" component={StickerTitle} fps={FPS} width={1080} height={1920} durationInFrames={framesFor(D.STICKER_TITLE.durationSec, FPS)} defaultProps={D.STICKER_TITLE} calculateMetadata={timedMetadata<StickerTitleProps>()} />
        <Composition id="PromoQuestionHook" component={QuestionHook} fps={FPS} width={1080} height={1920} durationInFrames={framesFor(D.QUESTION_HOOK.durationSec, FPS)} defaultProps={D.QUESTION_HOOK} calculateMetadata={timedMetadata<QuestionHookProps>()} />
        <Composition id="PromoTypeCards" component={TypeCards} fps={FPS} width={1080} height={1920} durationInFrames={framesFor(D.TYPE_CARDS.durationSec, FPS)} defaultProps={D.TYPE_CARDS} calculateMetadata={timedMetadata<TypeCardsProps>()} />
      </Folder>
      <Folder name="LowerThirds">
        <Composition id="PromoPriceTag" component={PriceTag} fps={FPS} width={1080} height={1920} durationInFrames={framesFor(D.PRICE_TAG.durationSec, FPS)} defaultProps={D.PRICE_TAG} calculateMetadata={timedMetadata<PriceTagProps>()} />
        <Composition id="PromoSpecChips" component={SpecChips} fps={FPS} width={1080} height={1920} durationInFrames={framesFor(D.SPEC_CHIPS.durationSec, FPS)} defaultProps={D.SPEC_CHIPS} calculateMetadata={timedMetadata<SpecChipsProps>()} />
        <Composition id="PromoLocationPin" component={LocationPin} fps={FPS} width={1080} height={1920} durationInFrames={framesFor(D.LOCATION_PIN.durationSec, FPS)} defaultProps={D.LOCATION_PIN} calculateMetadata={timedMetadata<LocationPinProps>()} />
        <Composition id="PromoSlashBar" component={SlashBar} fps={FPS} width={1080} height={1920} durationInFrames={framesFor(D.SLASH_BAR.durationSec, FPS)} defaultProps={D.SLASH_BAR} calculateMetadata={timedMetadata<SlashBarProps>()} />
      </Folder>
      <Folder name="Layouts">
        <Composition id="PromoTriPanel" component={TriPanel} fps={FPS} width={1080} height={1920} durationInFrames={framesFor(D.TRI_PANEL.durationSec, FPS)} defaultProps={D.TRI_PANEL} calculateMetadata={timedMetadata<TriPanelProps>()} />
        <Composition id="PromoDiagonalSplit" component={DiagonalSplit} fps={FPS} width={1080} height={1920} durationInFrames={framesFor(D.DIAGONAL_SPLIT.durationSec, FPS)} defaultProps={D.DIAGONAL_SPLIT} calculateMetadata={timedMetadata<DiagonalSplitProps>()} />
        <Composition id="PromoMosaicGrid" component={MosaicGrid} fps={FPS} width={1080} height={1920} durationInFrames={framesFor(D.MOSAIC_GRID.durationSec, FPS)} defaultProps={D.MOSAIC_GRID} calculateMetadata={timedMetadata<MosaicGridProps>()} />
        <Composition id="PromoPolaroidStack" component={PolaroidStack} fps={FPS} width={1080} height={1920} durationInFrames={framesFor(D.POLAROID_STACK.durationSec, FPS)} defaultProps={D.POLAROID_STACK} calculateMetadata={timedMetadata<PolaroidStackProps>()} />
      </Folder>
    </Folder>
  );
}
