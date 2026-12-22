import {useMemo, type ReactElement} from 'react';
import {AbsoluteFill, Sequence, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {createTikTokStyleCaptions, type Caption, type TikTokPage} from '@remotion/captions';
import type {VideoFormat} from '../../lib/formats';
import {fonts, fontWeights} from '../../theme/fonts';
import {overlays} from '../../theme/overlays';

export type CaptionsProps = {
  captions: Caption[];
  format: VideoFormat;
  /** Highlight color of the word being spoken. */
  accent: string;
  uppercase: boolean;
  /** 'transparent' for alpha export. */
  background: string;
  /** Larger = more words per page. */
  combineMs: number;
};

const TAIL_MS = 450;
const OUTLINE = overlays.colors.captionOutline;
const TEXT_SHADOW = [
  `3px 3px 0 ${OUTLINE}`,
  `-3px 3px 0 ${OUTLINE}`,
  `3px -3px 0 ${OUTLINE}`,
  `-3px -3px 0 ${OUTLINE}`,
  `0 3px 0 ${OUTLINE}`,
  `0 -3px 0 ${OUTLINE}`,
  `3px 0 0 ${OUTLINE}`,
  `-3px 0 0 ${OUTLINE}`,
  '0 10px 24px rgba(0,0,0,0.45)',
].join(', ');

interface PageProps {
  page: TikTokPage;
  accent: string;
  uppercase: boolean;
  fontSize: number;
}

/** Words pop in as they are spoken; the active word is enlarged and tinted. Layout never shifts. */
function CaptionPage({page, accent, uppercase, fontSize}: PageProps): ReactElement {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const nowMs = page.startMs + (frame / fps) * 1000;
  const enter = spring({frame, fps, config: {damping: 14, stiffness: 180}});
  return (
    <div
      style={{
        transform: `scale(${0.9 + 0.1 * enter})`,
        textAlign: 'center',
        fontFamily: fonts.display,
        fontWeight: fontWeights.extrabold,
        fontSize,
        lineHeight: 1.15,
        textTransform: uppercase ? 'uppercase' : 'none',
        color: overlays.colors.text,
        textShadow: TEXT_SHADOW,
        whiteSpace: 'pre-wrap',
      }}
    >
      {page.tokens.map((token, i) => {
        const started = nowMs >= token.fromMs;
        const active = started && nowMs < token.toMs;
        const local = Math.max(0, ((nowMs - token.fromMs) / 1000) * fps);
        const pop = started ? spring({frame: local, fps, config: {damping: 11, stiffness: 220}}) : 0;
        return (
          <span
            key={token.fromMs}
            style={{
              display: 'inline-block',
              opacity: started ? 1 : 0,
              color: active ? accent : overlays.colors.text,
              transform: `translateY(${(1 - pop) * 0.25}em) scale(${active ? 1.06 : 1})`,
            }}
          >
            {i === 0 ? token.text.trimStart() : token.text}
          </span>
        );
      })}
    </div>
  );
}

/** TikTok-style popup captions from VO word timings. Render with alpha and place over footage. */
export function CaptionsOverlay({captions, format, accent, uppercase, background, combineMs}: CaptionsProps): ReactElement {
  const {fps, width} = useVideoConfig();
  const {pages} = useMemo(() => createTikTokStyleCaptions({captions, combineTokensWithinMilliseconds: combineMs}), [captions, combineMs]);
  const fontSize = Math.round(width * (format === 'landscape' ? 0.037 : 0.074));
  const top = format === 'landscape' ? '74%' : '60%';
  return (
    <AbsoluteFill style={{background}}>
      {pages.map((page, index) => {
        const next = pages[index + 1];
        const lastToken = page.tokens[page.tokens.length - 1];
        const endMs = next ? next.startMs : (lastToken?.toMs ?? page.startMs) + TAIL_MS;
        const from = Math.round((page.startMs / 1000) * fps);
        const duration = Math.max(1, Math.round(((endMs - page.startMs) / 1000) * fps));
        return (
          <Sequence key={page.startMs} from={from} durationInFrames={duration} layout="none">
            <div style={{position: 'absolute', left: '7%', right: '7%', top, transform: 'translateY(-50%)'}}>
              <CaptionPage page={page} accent={accent} uppercase={uppercase} fontSize={fontSize} />
            </div>
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
}
