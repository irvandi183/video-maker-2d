/**
 * Per-shot tone fix for camera footage, no "look": brighten people in shadow without the milky, foggy result
 * a plain lift gives. Three optional steps, in this order:
 *   1. black point: the clip's raised black (haze, LED glare) is pulled back down to video black (16),
 *   2. sat: chroma gain around neutral (a dehazed shot reads greyer than it is),
 *   3. lift: a gamma-brightened copy blended in only where the blurred luma is dark, so backlit faces open up
 *      while LED walls, sky and white tent stay as shot. Luma only, so lifted shadows get no colour cast
 *      (an RGB curve turned LED-lit silhouettes red-brown).
 */
export interface ShadowLift {
  /** 0–1 blend weight in the darkest areas. */
  strength: number;
  /** Blurred luma (0–255) where the lift starts fading in. */
  from?: number;
  /** Blurred luma at and below which the full strength applies. */
  full?: number;
  /** Gamma of the brightened copy; lower = stronger. 0.55: luma 40 → 92, 128 → 175, 230 → 241. */
  gamma?: number;
}

export interface ToneFix {
  /** Input luma (limited range) that becomes video black 16. */
  black?: number;
  /** Chroma gain; 1 = camera. */
  sat?: number;
  lift?: ShadowLift;
}

export const LIFT_GAMMA = 0.55;
const VIDEO_BLACK = 16;
const VIDEO_WHITE = 235;
const MASK_DOWNSCALE = 8;
const MASK_SIGMA = 5;

function inRange(name: string, v: number, lo: number, hi: number): void {
  if (!(v >= lo && v <= hi)) {
    throw new Error(`toneFix: ${name} must be in [${lo}, ${hi}], got ${v}`);
  }
}

/** Levels on luma (black point) and chroma gain in one lutyuv; '' when both are neutral. */
function levelsFilter(black: number, sat: number): string {
  inRange('black', black, VIDEO_BLACK, 120);
  inRange('sat', sat, 0.5, 1.6);
  const parts: string[] = [];
  if (black > VIDEO_BLACK) {
    const gain = ((VIDEO_WHITE - VIDEO_BLACK) / (VIDEO_WHITE - black)).toFixed(4);
    parts.push(`y='clip(${VIDEO_BLACK}+(val-${black})*${gain},${VIDEO_BLACK},255)'`);
  }
  if (sat !== 1) {
    const c = `'clip(128+(val-128)*${sat.toFixed(3)},16,240)'`;
    parts.push(`u=${c}`, `v=${c}`);
  }
  return parts.length ? `lutyuv=${parts.join(':')}` : '';
}

/** Masked luma lift (see file comment); expects and returns a single stream. */
export function shadowLiftFilter(lift: ShadowLift, w: number, h: number): string {
  const {strength, from = 150, full = 45, gamma = LIFT_GAMMA} = lift;
  if (!(strength > 0 && strength <= 1)) {
    throw new Error(`toneFix: strength must be in (0, 1], got ${strength}`);
  }
  if (!(from > full && full >= 0 && from <= 255)) {
    throw new Error(`toneFix: need 0 ≤ full < from ≤ 255, got full ${full}, from ${from}`);
  }
  inRange('gamma', gamma, 0.3, 1);
  const weight = `255*${strength.toFixed(3)}*clip((${from}-val)/${from - full},0,1)`;
  const mask = [
    `scale=${Math.round(w / MASK_DOWNSCALE)}:${Math.round(h / MASK_DOWNSCALE)}`,
    `gblur=sigma=${MASK_SIGMA}`,
    `scale=${w}:${h}:flags=bicubic`,
    `lutyuv=y='${weight}':u=0:v=0`,
  ].join(',');
  return [
    'format=yuv444p,split=3[tf_o][tf_b][tf_m]',
    `[tf_b]lutyuv=y='255*pow(val/255,${gamma})'[tf_l]`,
    `[tf_m]${mask}[tf_k]`,
    '[tf_o][tf_l][tf_k]maskedmerge',
  ].join(';');
}

/**
 * ffmpeg -vf fragment for a frame already at w × h, or '' when the fix changes nothing.
 * Output is yuv420p when anything was applied.
 */
export function toneFixFilter(fix: ToneFix, w: number, h: number): string {
  const steps = [levelsFilter(fix.black ?? VIDEO_BLACK, fix.sat ?? 1), fix.lift ? shadowLiftFilter(fix.lift, w, h) : ''].filter(Boolean);
  return steps.length ? `${steps.join(',')},format=yuv420p` : '';
}
