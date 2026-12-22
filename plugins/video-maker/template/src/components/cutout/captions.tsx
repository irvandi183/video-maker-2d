import type {Caption} from '@remotion/captions';
import {createTikTokStyleCaptions} from '@remotion/captions';
import type {ReactElement} from 'react';
import {useVideoConfig} from 'remotion';
import type {TimedWord} from '../../lib/vo-schedule';
import {DISPLAY_FONT, displayWeights} from '../../theme/display-font';
import {cutout} from '../../theme/cutout';
import {useStepped, useU} from './index';

type Page = ReturnType<typeof createTikTokStyleCaptions>['pages'][number];

/** Caption pages per line, so a page never mixes the end of one sentence with the next. */
export function buildPages(lines: ReadonlyArray<{words: readonly TimedWord[]}>, combineMs = 850): Page[] {
  return lines.flatMap((line) => {
    const captions: Caption[] = line.words.map((w, i) => ({text: `${i === 0 ? '' : ' '}${w.word}`, startMs: w.start * 1000, endMs: w.end * 1000, timestampMs: w.start * 1000, confidence: 1}));
    return createTikTokStyleCaptions({captions, combineTokensWithinMilliseconds: combineMs}).pages;
  });
}

interface CutoutCaptionsProps {
  pages: Page[];
  /** Top of the strip in design px. */
  top: number;
  /** Return true to hide captions at a given time (ms). */
  hidden?: (ms: number) => boolean;
}

/** Word-by-word captions on a paper strip; the spoken word gets a mustard scrap. Stepped like the cutouts. */
export function CutoutCaptions({pages, top, hidden}: CutoutCaptionsProps): ReactElement | null {
  const {fps} = useVideoConfig();
  const ms = (useStepped() / fps) * 1000;
  const u = useU();
  const page = pages.find((p, i) => ms >= p.startMs && ms < (pages[i + 1]?.startMs ?? p.startMs + p.durationMs));
  if (!page || ms > page.startMs + page.durationMs + 400 || hidden?.(ms)) {
    return null;
  }
  return (
    <div style={{position: 'absolute', left: 60 * u, right: 60 * u, top: top * u, display: 'flex', justifyContent: 'center', zIndex: 40}}>
      <div style={{padding: `${14 * u}px ${26 * u}px`, background: cutout.colors.cream, borderRadius: 8 * u, transform: 'rotate(-1.5deg)', filter: `drop-shadow(${4 * u}px ${8 * u}px 0 ${cutout.colors.shadow})`, fontFamily: DISPLAY_FONT, fontWeight: displayWeights.extrabold, fontSize: 54 * u, color: cutout.colors.ink, textAlign: 'center', lineHeight: 1.2}}>
        {page.tokens.map((t) => {
          const active = ms >= t.fromMs && ms < t.toMs;
          return (
            <span key={`${t.fromMs}-${t.text}`} style={{whiteSpace: 'pre', background: active ? cutout.colors.mustard : 'transparent', borderRadius: 4 * u}}>
              {t.text}
            </span>
          );
        })}
      </div>
    </div>
  );
}
