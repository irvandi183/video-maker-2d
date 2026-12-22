import {DISPLAY_FONT, displayWeights} from './display-font';

/**
 * Style S3 (kinetic type): kinetic-typography promo. Three colour blocks (sun → leaf → ink),
 * white sticker outlines, yellow = the key info. Primitives: src/components/styles/s3-kinetic/.
 */
export const kinetic = {
  colors: {
    sun: '#FFC21A',
    sunRay: '#FFD24D',
    sunGlow: '#FFE48A',
    sunDeep: '#D99A00',
    leaf: '#0C6B3A',
    leafRay: '#0F7A43',
    leafGlow: '#1C9A58',
    leafDeep: '#074A27',
    ink: '#131729',
    inkRay: '#1A2037',
    inkGlow: '#2A3358',
    inkDeep: '#0A0D18',
    white: '#FFFFFF',
    /** Myth / wrong: badge and strike-through. */
    alert: '#E5402B',
    cream: '#FFF3D1',
    water: '#5ED3F3',
    waterDeep: '#2BA3CC',
    sludge: '#8A5A2B',
    sludgeDeep: '#5E3B19',
    murky: '#C9AE72',
    tank: '#FFF8E8',
    dimTank: 'rgba(7, 40, 22, 0.42)',
    string: '#E23B2E',
    shadow: 'rgba(0, 0, 0, 0.30)',
    shadowSoft: 'rgba(0, 0, 0, 0.16)',
    speed: 'rgba(255, 255, 255, 0.85)',
    flash: 'rgba(255, 255, 255, 0.85)',
    dimWhite: 'rgba(255, 255, 255, 0.28)',
    dimInk: 'rgba(19, 23, 41, 0.18)',
    /** Caption plate over footage. */
    plate: 'rgba(19, 23, 41, 0.78)',
    /** Top-of-frame scrim behind headlines over footage. */
    scrim: 'rgba(10, 13, 24, 0.55)',
  },
  /**
   * Standard glyphs only (ligatures and contextual alternates off) for the tracked caps of S3. Note:
   * Keep tracked caps at ≥ 40 px where possible: thin strokes of the display font look weak in
   * small semibold text.
   */
  font: {family: DISPLAY_FONT, weights: displayWeights, features: '"liga" 0, "clig" 0, "calt" 0, "dlig" 0'},
  /** Outline width as a fraction of font size (DESIGN-RULES: 6–8%). */
  stroke: {sticker: 0.07, caption: 0.075, icon: 2.4, art: 6},
  radius: {sticker: 26, chip: 18, card: 34, pill: 999},
} as const;

export type KineticTheme = typeof kinetic;

/** Scene colour block: base fill, sunburst ray, centre glow, extrude shade. */
export interface SceneTone {
  base: string;
  ray: string;
  glow: string;
  deep: string;
  /** Caption words, current-word chip and chip text. */
  text: string;
  chip: string;
  chipText: string;
}

const c = kinetic.colors;

export const TONES = {
  intro: {base: c.sun, ray: c.sunRay, glow: c.sunGlow, deep: c.sunDeep, text: c.ink, chip: c.leaf, chipText: c.white},
  how: {base: c.leaf, ray: c.leafRay, glow: c.leafGlow, deep: c.leafDeep, text: c.white, chip: c.sun, chipText: c.ink},
  cta: {base: c.ink, ray: c.inkRay, glow: c.inkGlow, deep: c.inkDeep, text: c.white, chip: c.sun, chipText: c.ink},
  /** Over user footage: white words on the plate, current word on a yellow chip. */
  footage: {base: c.ink, ray: c.inkRay, glow: c.inkGlow, deep: c.inkDeep, text: c.white, chip: c.sun, chipText: c.ink},
} as const satisfies Record<string, SceneTone>;
