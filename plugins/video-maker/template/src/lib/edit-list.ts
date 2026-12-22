/**
 * Footage edit list: shots cut to VO seconds → Remotion sequence frames.
 *
 * A shot starts exactly on its cut and fades in over `xf` frames while the previous shot keeps playing
 * underneath (the previous sequence is extended by the incoming `xf`). Cuts stay frame-exact to the VO, which
 * matters for inserts that carry their own timing (an animated board or counter).
 */
export interface EditShot {
  id: string;
  /** Cut in, VO seconds. */
  start: number;
  /** Cut out, VO seconds (= next shot's start). */
  end: number;
  /** In-point in the source clip, seconds. Omit for inserts that are not footage. */
  src?: number;
  /** Playback speed of the source (0.7 = slow motion). */
  rate?: number;
  /** Cross-fade in, frames. The first shot fades from black. */
  xf?: number;
}

export interface PlacedShot {
  id: string;
  from: number;
  durationInFrames: number;
  fadeIn: number;
  /** Seconds into the trimmed working file at the shot's first frame. */
  trimIn: number;
  rate: number;
}

export const HANDLE_SEC = 0.5;
export const DEFAULT_XF = 6;
const EPS = 1e-6;

/** Where the trimmed working copy of a shot's source starts (keeps a handle before the in-point). */
export const trimStart = (src: number): number => Math.max(0, src - HANDLE_SEC);

/** Source range (seconds) a working copy must cover: in-point handle to the end plus the outgoing fade and a handle. */
export function trimRange(shot: EditShot, nextXf: number, fps: number): {from: number; to: number} {
  if (shot.src === undefined) {
    throw new Error(`trimRange: shot ${shot.id} has no source`);
  }
  const rate = shot.rate ?? 1;
  return {from: trimStart(shot.src), to: shot.src + (shot.end - shot.start + nextXf / fps) * rate + HANDLE_SEC};
}

function check(shots: readonly EditShot[]): void {
  shots.forEach((s, i) => {
    if (!(s.end > s.start)) {
      throw new Error(`placeShots: shot ${s.id} ends before it starts`);
    }
    if ((s.rate ?? 1) <= 0) {
      throw new Error(`placeShots: shot ${s.id} has a non-positive rate`);
    }
    const prev = shots[i - 1];
    if (prev && Math.abs(prev.end - s.start) > EPS) {
      throw new Error(`placeShots: gap or overlap between ${prev.id} and ${s.id}`);
    }
  });
}

/** Sequence placement of every shot in clip frames (clip frame 0 = VO second `clipStart`). */
export function placeShots(shots: readonly EditShot[], clipStart: number, fps: number): PlacedShot[] {
  check(shots);
  const frameOf = (sec: number): number => Math.round((sec - clipStart) * fps);
  return shots.map((s, i) => {
    const next = shots[i + 1];
    const tail = next ? (next.xf ?? DEFAULT_XF) : 0;
    const from = frameOf(s.start);
    const fadeIn = i === 0 ? (s.xf ?? 0) : (s.xf ?? DEFAULT_XF);
    return {
      id: s.id,
      from,
      durationInFrames: frameOf(s.end) + tail - from,
      fadeIn,
      trimIn: s.src === undefined ? 0 : s.src - trimStart(s.src),
      rate: s.rate ?? 1,
    };
  });
}

/** 0 → 1 opacity of a shot over its fade-in. */
export function fadeOpacity(localFrame: number, fadeIn: number): number {
  if (fadeIn <= 0) {
    return 1;
  }
  return Math.min(1, Math.max(0, localFrame / fadeIn));
}
