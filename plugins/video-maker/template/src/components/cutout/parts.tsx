import type {ReactNode} from 'react';
import type {Part} from '../parts';
import {Cut, type Entrance} from './index';

export {AtGlobalTime, PartView, partMeta, SoloPart, type Part, type PartMeta} from '../parts';

export interface PieceOptions {
  from: number;
  to: number;
  x: number;
  y: number;
  w?: number;
  h?: number;
  rotate?: number;
  entrance?: Entrance;
  boil?: number;
  shadow?: boolean;
}

const EXIT_FRAMES = 6;

/** A paper-cutout sticker part: pops in at `from`, exits just before `to`. */
export function piece(id: string, o: PieceOptions, node: ReactNode, lane = 'sticker'): Part {
  const duration = o.to - o.from;
  return {
    id,
    lane,
    kind: 'overlay',
    from: o.from,
    duration,
    render: () => (
      <Cut x={o.x} y={o.y} w={o.w} h={o.h} at={0} out={duration - EXIT_FRAMES} seed={id} from={o.entrance} rotate={o.rotate} boilAmount={o.boil} shadow={o.shadow}>
        {node}
      </Cut>
    ),
  };
}
