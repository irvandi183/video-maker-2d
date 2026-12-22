import type {ReactElement} from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {MediaFill, OutlinedText, useUnit} from '../../components/promo/primitives';
import {ease} from '../../lib/easing';
import type {VideoFormat} from '../../lib/formats';
import {cycle, gridTiles, lerpRect, type Rect} from '../../lib/promo-layout';
import {progress} from '../../lib/timing';
import {promo} from '../../theme/promo';
import type {MediaItem} from './layout-types';

export type MosaicGridProps = {
  /** Up to 9 shots; fewer are repeated to fill the grid. */
  tiles: MediaItem[];
  title: string;
  /** Tile (0–8, row-major) that grows to full screen. */
  zoomIndex: number;
  /** When the zoom starts, in seconds. */
  zoomAtSec: number;
  format: VideoFormat;
  durationSec: number;
  background: string;
};

/** Pop order: centre first, then corners, then edges. */
const ORDER = [4, 0, 8, 2, 6, 1, 7, 3, 5] as const;
const T = {first: 2, step: 2, title: 18, zoom: 18} as const;

interface TileProps {
  item: MediaItem;
  rect: Rect;
  index: number;
  zoomT: number;
  isZoom: boolean;
}

function Tile({item, rect, index, zoomT, isZoom}: TileProps): ReactElement {
  const frame = useCurrentFrame();
  const {fps, width, height, durationInFrames} = useVideoConfig();
  const unit = useUnit();
  const order = ORDER.indexOf(index as (typeof ORDER)[number]);
  const pop = spring({frame: frame - T.first - order * T.step, fps, config: {damping: 15, stiffness: 170}});
  const r = isZoom ? lerpRect(rect, {x: 0, y: 0, width, height}, zoomT) : rect;
  const radius = (1 - (isZoom ? zoomT : 0)) * 18 * unit;
  const zoom = 1.12 - 0.12 * progress(frame, 0, durationInFrames);
  return (
    <div style={{position: 'absolute', left: r.x, top: r.y, width: r.width, height: r.height, borderRadius: radius, overflow: 'hidden', zIndex: isZoom ? 2 : 1, opacity: isZoom ? 1 : 1 - zoomT, transform: `scale(${pop})`}}>
      <MediaFill src={item.src} label={item.label} tone={index} zoom={zoom} trimStartSec={item.trimStartSec} />
    </div>
  );
}

/** #18 Mosaic grid: 9 tiles pop in, centre title, then one tile grows to full screen. */
export function MosaicGrid(props: MosaicGridProps): ReactElement {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const unit = useUnit();
  const tiles = gridTiles(width, height, 3, 3, 10 * unit, 14 * unit);
  const zoomAt = Math.round(props.zoomAtSec * fps);
  const zoomT = progress(frame, zoomAt, T.zoom, ease.inOutCubic);
  const title = spring({frame: frame - T.title, fps, config: {damping: 10, stiffness: 180}});
  const scrim = progress(frame, T.title - 4, 10) * (1 - zoomT);
  return (
    <AbsoluteFill style={{background: props.background}}>
      {tiles.map((rect, i) => (
        <Tile key={i} item={cycle(props.tiles, i)} rect={rect} index={i} zoomT={zoomT} isZoom={i === props.zoomIndex} />
      ))}
      <AbsoluteFill style={{background: promo.colors.shadow, opacity: scrim, zIndex: 3}} />
      <AbsoluteFill style={{zIndex: 4, display: 'grid', placeItems: 'center', opacity: 1 - Math.min(1, zoomT * 2)}}>
        <div style={{transform: `scale(${title}) rotate(${(1 - title) * -6}deg)`, textAlign: 'center', padding: `0 ${40 * unit}px`}}>
          <OutlinedText size={92} color={promo.colors.white} outline={promo.colors.ink} outlineRatio={0.06} style={{whiteSpace: 'normal'}}>
            {props.title}
          </OutlinedText>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
