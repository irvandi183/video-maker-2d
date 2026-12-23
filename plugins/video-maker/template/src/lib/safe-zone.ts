import type {Rect} from './promo-layout';

/**
 * 9:16 safe zone for Instagram Reels (measured from a Reels UI spec sheet): 1080×1920, UI covers
 * the top 220 px, the bottom 450 px, 35 px on the sides and a 100 px button column (like, comment,
 * share) at the lower right of the safe zone. Rule text: `references/safe-zone.md (video-maker skill)`.
 */
export const CANVAS_9X16 = {width: 1080, height: 1920} as const;

/** Everything not covered by the Reels UI: x 35–1045, y 220–1470. */
export const REELS_SAFE: Rect = {x: 35, y: 220, width: 1010, height: 1250};

/**
 * Button column cutting into the lower right of {@link REELS_SAFE}: x 945–1045. The spec image does
 * not dimension its top edge; y 1080 (mid-frame) is a conservative reading of the drawing.
 */
export const REELS_BUTTONS: Rect = {x: 945, y: 1080, width: 100, height: 390};

/**
 * Default area for text, numbers and CTAs (x 60–945, y 250–1450). In practice
 * the IG description does not need the full 450 px, so captions may sit down to y 1450.
 * TikTok-first videos keep captions ≤ y 1400 (rule text in references/safe-zone.md (video-maker skill)).
 */
export const TEXT_AREA: Rect = {x: 60, y: 250, width: 885, height: 1200};

/**
 * Centred text sits on the middle of the frame, never on the middle of {@link TEXT_AREA} (x 502), which looks
 * shifted to the left. The safe zone only limits how wide it may get.
 */
export const TEXT_CENTER_X = CANVAS_9X16.width / 2;

export type SafeArea = 'reels' | 'text';
export type SafeZoneIssue = 'top' | 'bottom' | 'left' | 'right' | 'buttons';

const right = (r: Rect): number => r.x + r.width;
const bottom = (r: Rect): number => r.y + r.height;

/** True when the two rects share a positive area (touching edges do not count). */
export function overlaps(a: Rect, b: Rect): boolean {
  return a.x < right(b) && right(a) > b.x && a.y < bottom(b) && bottom(a) > b.y;
}

/**
 * Which edges of the safe area `rect` crosses. Empty array = safe.
 * `'reels'` checks the full Reels zone including the button column; `'text'` the stricter text area.
 */
export function safeZoneIssues(rect: Rect, area: SafeArea = 'reels'): SafeZoneIssue[] {
  const zone = area === 'reels' ? REELS_SAFE : TEXT_AREA;
  const issues: SafeZoneIssue[] = [];
  if (rect.y < zone.y) issues.push('top');
  if (bottom(rect) > bottom(zone)) issues.push('bottom');
  if (rect.x < zone.x) issues.push('left');
  if (right(rect) > right(zone)) issues.push('right');
  if (area === 'reels' && overlaps(rect, REELS_BUTTONS)) issues.push('buttons');
  return issues;
}

/** Widest box centred on {@link TEXT_CENTER_X} that stays clear of the Reels UI between `y` and `y + height`. */
export function maxCenteredWidth(y: number, height: number): number {
  const besideButtons = y < bottom(REELS_BUTTONS) && y + height > REELS_BUTTONS.y;
  const edge = besideButtons ? REELS_BUTTONS.x : right(REELS_SAFE);
  return 2 * (edge - TEXT_CENTER_X);
}

/** Regions the Reels UI covers, for drawing a guide: the four bands outside the safe zone. */
export function uiBands(canvas: {width: number; height: number} = CANVAS_9X16): Rect[] {
  const {width, height} = canvas;
  const z = REELS_SAFE;
  return [
    {x: 0, y: 0, width, height: z.y},
    {x: 0, y: bottom(z), width, height: height - bottom(z)},
    {x: 0, y: z.y, width: z.x, height: z.height},
    {x: right(z), y: z.y, width: width - right(z), height: z.height},
  ];
}

/**
 * ffmpeg filter that draws the guide on a 1080×1920 frame: UI bands shaded, button column red,
 * text area outlined green.
 */
export function guideFilter(): string {
  const box = (r: Rect, color: string, thickness: string): string =>
    `drawbox=x=${r.x}:y=${r.y}:w=${r.width}:h=${r.height}:color=${color}:t=${thickness}`;
  return [
    ...uiBands().map((r) => box(r, 'black@0.55', 'fill')),
    box(REELS_BUTTONS, 'red@0.45', 'fill'),
    box(REELS_SAFE, 'red@0.9', '3'),
    box(TEXT_AREA, 'lime@0.9', '3'),
  ].join(',');
}

/** `count` times spread evenly inside (0, duration), avoiding the very first and last frame. */
export function sampleTimes(duration: number, count: number): number[] {
  if (duration <= 0 || count <= 0) return [];
  const step = duration / (count + 1);
  return Array.from({length: count}, (_, i) => Math.round(step * (i + 1) * 100) / 100);
}
