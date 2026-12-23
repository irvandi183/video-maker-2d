import {describe, expect, it} from 'vitest';
import {
  REELS_BUTTONS,
  REELS_SAFE,
  TEXT_AREA,
  TEXT_CENTER_X,
  guideFilter,
  maxCenteredWidth,
  overlaps,
  safeZoneIssues,
  sampleTimes,
  uiBands,
} from '../src/lib/safe-zone';

describe('zone constants', () => {
  it('matches the Reels spec: top 220, bottom 450, sides 35 on 1080×1920', () => {
    expect(REELS_SAFE.y).toBe(220);
    expect(1920 - (REELS_SAFE.y + REELS_SAFE.height)).toBe(450);
    expect(REELS_SAFE.x).toBe(35);
    expect(1080 - (REELS_SAFE.x + REELS_SAFE.width)).toBe(35);
  });

  it('puts a 100 px button column flush with the safe zone right edge and bottom', () => {
    expect(REELS_BUTTONS.width).toBe(100);
    expect(REELS_BUTTONS.x + REELS_BUTTONS.width).toBe(REELS_SAFE.x + REELS_SAFE.width);
    expect(REELS_BUTTONS.y + REELS_BUTTONS.height).toBe(REELS_SAFE.y + REELS_SAFE.height);
  });

  it('keeps the text area inside the Reels zone and left of the buttons', () => {
    expect(safeZoneIssues(TEXT_AREA, 'reels')).toEqual([]);
  });
});

describe('overlaps', () => {
  const a = {x: 0, y: 0, width: 10, height: 10};

  it('detects a shared area', () => {
    expect(overlaps(a, {x: 5, y: 5, width: 10, height: 10})).toBe(true);
  });

  it('ignores rects that only touch', () => {
    expect(overlaps(a, {x: 10, y: 0, width: 5, height: 5})).toBe(false);
  });
});

describe('safeZoneIssues', () => {
  it('accepts a sticker in the middle of the frame', () => {
    expect(safeZoneIssues({x: 110, y: 1330, width: 640, height: 110})).toEqual([]);
  });

  it('flags a headline in the top UI band', () => {
    expect(safeZoneIssues({x: 100, y: 150, width: 600, height: 120})).toEqual(['top']);
  });

  it('flags a caption that runs into the bottom 450 px', () => {
    expect(safeZoneIssues({x: 100, y: 1400, width: 600, height: 120})).toEqual(['bottom']);
  });

  it('flags text touching the screen edges', () => {
    expect(safeZoneIssues({x: 0, y: 500, width: 1080, height: 100})).toEqual(['left', 'right']);
  });

  it('flags a CTA under the like/share buttons even inside the outer zone', () => {
    expect(safeZoneIssues({x: 700, y: 1200, width: 300, height: 100})).toEqual(['buttons']);
  });

  it('allows the right strip above the buttons in the Reels zone but not in the text area', () => {
    const rect = {x: 700, y: 600, width: 300, height: 100};
    expect(safeZoneIssues(rect, 'reels')).toEqual([]);
    expect(safeZoneIssues(rect, 'text')).toEqual(['right']);
  });

  it('applies the stricter text margins', () => {
    expect(safeZoneIssues({x: 40, y: 230, width: 200, height: 1230}, 'text')).toEqual(['top', 'bottom', 'left']);
    expect(safeZoneIssues({x: 100, y: 1350, width: 600, height: 90}, 'text')).toEqual([]);
  });
});

describe('uiBands', () => {
  it('covers exactly the frame area outside the safe zone', () => {
    const area = uiBands().reduce((sum, r) => sum + r.width * r.height, 0);
    expect(area).toBe(1080 * 1920 - REELS_SAFE.width * REELS_SAFE.height);
    uiBands().forEach((band) => expect(overlaps(band, REELS_SAFE)).toBe(false));
  });
});

describe('guideFilter', () => {
  it('shades four bands, fills the buttons and outlines both zones', () => {
    const filter = guideFilter();
    expect(filter.split(',')).toHaveLength(7);
    expect(filter).toContain('drawbox=x=945:y=1080:w=100:h=390:color=red@0.45:t=fill');
    expect(filter).toContain('drawbox=x=60:y=250:w=885:h=1200:color=lime@0.9:t=3');
  });
});

describe('sampleTimes', () => {
  it('spreads samples evenly inside the duration', () => {
    expect(sampleTimes(10, 4)).toEqual([2, 4, 6, 8]);
  });

  it('returns nothing for an empty clip or zero samples', () => {
    expect(sampleTimes(0, 3)).toEqual([]);
    expect(sampleTimes(10, 0)).toEqual([]);
  });
});

describe('centred text', () => {
  it('is centred on the frame, not on the text area', () => {
    expect(TEXT_CENTER_X).toBe(540);
  });

  it('may use the full safe width above the button column and less beside it', () => {
    expect(maxCenteredWidth(272, 250)).toBe(1010);
    expect(maxCenteredWidth(1340, 110)).toBe(810);
  });
});
