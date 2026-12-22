import {describe, expect, it} from 'vitest';
import {baseName, finalizeMeta, isManagedProjectName, relinkMaterials, toCapcutPath} from '../src/lib/capcut-draft';

describe('isManagedProjectName', () => {
  it('only accepts our cc_ drafts', () => {
    expect(isManagedProjectName('cc_promo_v001')).toBe(true);
    expect(isManagedProjectName('1028 (2)')).toBe(false);
    expect(isManagedProjectName('cc_../x')).toBe(false);
    expect(isManagedProjectName('cc_')).toBe(false);
  });
});

describe('path helpers', () => {
  it('converts to forward slashes and takes base names from either separator', () => {
    expect(toCapcutPath('C:\\a\\b.mp4')).toBe('C:/a/b.mp4');
    expect(baseName('E:\\work\\x\\video_1.mp4')).toBe('video_1.mp4');
    expect(baseName('/x/y/audio.mp3')).toBe('audio.mp3');
  });
});

describe('relinkMaterials', () => {
  const content = {
    id: 'OLD',
    tracks: [],
    materials: {
      videos: [{path: 'E:\\work\\VectCutAPI\\dfd\\assets\\video\\v1.mp4'}, {path: ''}, {type: 'text'}],
      audios: [{path: 'E:\\work\\VectCutAPI\\dfd\\assets\\audio\\a1.mp3'}, {path: 'D:\\elsewhere\\gone.mp3'}],
      texts: [{content: 'hi'}],
    },
  };
  const index = {'v1.mp4': 'C:\\proj\\assets\\video\\v1.mp4', 'a1.mp3': 'C:\\proj\\assets\\audio\\a1.mp3'};

  it('relinks known assets, reports unknown ones, sets a new id', () => {
    const result = relinkMaterials(content, index, 'NEW');
    expect(result.relinked).toBe(2);
    expect(result.missing).toEqual(['D:\\elsewhere\\gone.mp3']);
    expect(result.content.id).toBe('NEW');
    const materials = result.content.materials as {videos: {path?: string}[]; audios: {path?: string}[]; texts: unknown[]};
    expect(materials.videos[0].path).toBe('C:/proj/assets/video/v1.mp4');
    expect(materials.audios[0].path).toBe('C:/proj/assets/audio/a1.mp3');
    expect(materials.texts).toEqual([{content: 'hi'}]);
  });

  it('does not mutate the input', () => {
    relinkMaterials(content, index, 'NEW');
    expect(content.id).toBe('OLD');
    expect(content.materials.videos[0].path).toContain('VectCutAPI');
  });

  it('rejects content without materials', () => {
    expect(() => relinkMaterials({}, index, 'X')).toThrow(/materials/);
  });
});

describe('finalizeMeta', () => {
  it('sets identity and real location', () => {
    const meta = finalizeMeta(
      {draft_name: '0707', draft_id: 'FIXED', other: 1},
      {name: 'cc_a', folder: 'C:\\d\\cc_a', root: 'C:\\d', draftId: 'UUID', nowMicros: 5},
    );
    expect(meta).toMatchObject({
      draft_name: 'cc_a',
      draft_fold_path: 'C:/d/cc_a',
      draft_root_path: 'C:/d',
      draft_id: 'UUID',
      tm_draft_create: 5,
      tm_draft_modified: 5,
      other: 1,
    });
  });

  it('rejects non-object meta', () => {
    expect(() => finalizeMeta(null, {name: 'a', folder: 'b', root: 'c', draftId: 'd', nowMicros: 0})).toThrow();
  });
});
