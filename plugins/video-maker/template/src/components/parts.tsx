import type {ReactElement, ReactNode} from 'react';
import {Sequence} from 'remotion';
import type {PartSpan} from '../lib/parts';

/**
 * One editable piece of a video (sticker, caption block, transition, 2D scene background), shared by
 * every style. The full MP4 renders every part in place; the CapCut export renders each part alone
 * (`SoloPart`) so it lands in the draft as its own clip at `from`.
 */
export interface Part extends PartSpan {
  /** 'overlay' → transparent ProRes on an overlay track; 'scene' → opaque MP4 on the main track. */
  kind: 'overlay' | 'scene';
  render: () => ReactElement;
}

/** Index entry passed to the export script (no render function). */
export type PartMeta = Omit<Part, 'render'>;

export function PartView({part}: {part: Part}): ReactElement {
  return (
    <Sequence name={part.id} from={part.from} durationInFrames={part.duration}>
      {part.render()}
    </Sequence>
  );
}

/** Renders a part alone with its first frame at 0 (inner frames match the full video). */
export function SoloPart({part}: {part: Part}): ReactElement {
  return (
    <Sequence from={-part.from}>
      <PartView part={part} />
    </Sequence>
  );
}

/** Content that needs the global frame (e.g. captions with absolute times) inside a part. */
export function AtGlobalTime({from, children}: {from: number; children: ReactNode}): ReactElement {
  return <Sequence from={-from}>{children}</Sequence>;
}

export function partMeta(parts: readonly Part[]): PartMeta[] {
  return parts.map(({render: _render, ...meta}) => meta);
}
