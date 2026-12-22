import type {CSSProperties, ReactElement} from 'react';
import {AbsoluteFill, Img, interpolate, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ease} from '../../lib/easing';
import {fadeOpacity, type PlacedShot, trimStart} from '../../lib/edit-list';
import {panelRects, type Rect} from '../../lib/panels';
import {type RecapMedia, recapPaths, type RecapScene} from '../../lib/recap';
import {recap} from '../../theme/recap';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
/** Slow push-in over a picture's time on screen; a still photo needs more of it than a moving clip. */
const PUSH_CLIP = 0.03;
const PUSH_PHOTO = 0.06;
/** Panels settle from a slight zoom one after another; they are all on screen from the first frame (no empty cells). */
const SETTLE_FRAMES = 14;
const SETTLE_ZOOM = 0.08;
const SETTLE_STAGGER = 4;
const LABEL_SIZE = 40;

interface PictureProps {
  media: RecapMedia;
  workDir: string;
  duration: number;
  fit: 'cover' | 'contain';
  tint: string;
  /** Frame this panel starts settling (multi-panel scenes only). */
  delay?: number;
}

function Placeholder({label, tint, style}: {label: string; tint: string; style: CSSProperties}): ReactElement {
  return (
    <div style={{...style, background: tint, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
      <span style={{fontFamily: recap.fonts.label, fontSize: LABEL_SIZE, fontWeight: 600, color: recap.colors.label, textAlign: 'center', padding: 40}}>{label}</span>
    </div>
  );
}

function Picture({media, workDir, duration, fit, tint, delay}: PictureProps): ReactElement {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {workFile, photoFile} = recapPaths(workDir);
  const t = interpolate(frame, [0, duration], [0, 1], clamp);
  const settle = delay === undefined ? 0 : 1 - interpolate(frame, [delay, delay + SETTLE_FRAMES], [0, 1], {...clamp, easing: ease.outCubic});
  const push = media.kind === 'clip' ? PUSH_CLIP : PUSH_PHOTO;
  const style: CSSProperties = {
    width: '100%',
    height: '100%',
    objectFit: fit,
    objectPosition: media.position ?? '50% 50%',
    transform: `scale(${((1 + push * ease.inOutSine(t)) * (1 + SETTLE_ZOOM * settle)).toFixed(4)})`,
  };
  if (media.kind === 'placeholder') {
    return <Placeholder label={media.id} tint={tint} style={style} />;
  }
  if (media.kind === 'photo') {
    return <Img src={staticFile(photoFile(media.id))} style={style} />;
  }
  const src = media.src ?? 0;
  return <OffthreadVideo src={staticFile(workFile(media.id))} muted startFrom={Math.round((src - trimStart(src)) * fps)} playbackRate={media.rate ?? 1} style={style} />;
}

/** One scene of a recap: its pictures in their panels, edge to edge, footage audio muted. */
export function SceneView({scene, placed, workDir}: {scene: RecapScene; placed: PlacedShot; workDir: string}): ReactElement {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const single = scene.layout === 'center';
  const stage: Rect = {x: 0, y: 0, w: width, h: height};
  const rects = single ? [stage] : panelRects(scene.layout, width, height);
  const multi = scene.media.length > 1;
  return (
    <AbsoluteFill style={{opacity: fadeOpacity(frame, placed.fadeIn), background: recap.colors.stage}}>
      {scene.media.map((m, i) => (
        <div key={m.id} style={{position: 'absolute', left: rects[i].x, top: rects[i].y, width: rects[i].w, height: rects[i].h, overflow: 'hidden'}}>
          <Picture
            media={m}
            workDir={workDir}
            duration={placed.durationInFrames}
            fit={single ? 'contain' : 'cover'}
            tint={recap.colors.placeholders[i % recap.colors.placeholders.length]}
            delay={multi ? i * SETTLE_STAGGER : undefined}
          />
        </div>
      ))}
    </AbsoluteFill>
  );
}
