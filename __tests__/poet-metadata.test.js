jest.mock('../tools/libs/caching.js', () => ({
  isFileModified: () => false,
  loadCachedJSON: () => null,
  writeCachedJSON: jest.fn(),
  force_reload: false,
}));

jest.mock('../tools/libs/helpers.js', () => ({
  fileExists: jest.fn(() => false),
  safeMkdir: () => {},
  writeJSON: jest.fn(),
  resizeImage: () => {},
}));

jest.mock('../tools/build-static/xml.js', () => ({
  loadXMLDoc: () => null,
  safeGetText: () => null,
  safeGetAttr: () => null,
  getChildByTagName: () => null,
  getElementsByTagName: () => [],
}));

import { writeCachedJSON } from '../tools/libs/caching.js';
import { fileExists, writeJSON } from '../tools/libs/helpers.js';
import { build_poets_json } from '../tools/build-static/poets.js';

describe('beregnede digtermetadata', () => {
  beforeEach(() => {
    fileExists.mockReturnValue(false);
    writeCachedJSON.mockClear();
    writeJSON.mockClear();
  });

  it('updates the author of a debut in a newspaper and clears removed flags', () => {
    const poet = { id: 'writer', has_mentions: false };
    const text = {
      id: 'a', title: 'Sang', poetId: poet.id, sourcePoetId: 'papers',
      workId: 'issue', debut: true, dates: { published: '1831-03-08' },
    };
    const collected = {
      poets: new Map([[poet.id, poet]]),
      works: new Map([['papers/issue', { published: '1831' }]]),
      textsByPoet: new Map([[poet.id, [text, { ...text, id: 'b', debut: undefined }]]]),
      person_or_keyword_refs: new Map(),
    };
    expect(build_poets_json(collected)).toContain(poet.id);
    expect(poet.debuts).toEqual([{ id: 'a', title: 'Sang', date: '1831-03-08' }]);
    expect(build_poets_json(collected).size).toBe(0);
    delete text.dates;
    expect(build_poets_json(collected)).toContain(poet.id);
    expect(poet.debuts[0].date).toBe('1831');
    delete text.debut;
    expect(build_poets_json(collected)).toContain(poet.id);
    expect(poet.debuts).toBeUndefined();
  });

  it('markerer digteren dirty, når has_mentions ændres til false', () => {
    const horn = { id: 'horn', has_mentions: true };
    const collected = {
      poets: new Map([['horn', horn]]),
      works: new Map(),
      person_or_keyword_refs: new Map(),
    };

    const dirtyPoetIds = build_poets_json(collected);

    expect(dirtyPoetIds).toEqual(new Set(['horn']));
    expect(horn.has_mentions).toBe(false);
    expect(writeJSON).toHaveBeenCalledWith('public/api/horn.json', horn);
    expect(writeCachedJSON).toHaveBeenCalledWith(
      'collected.poets',
      Array.from(collected.poets)
    );
  });

  it('markerer digteren dirty, når has_mentions ændres til true', () => {
    const horn = { id: 'horn', has_mentions: false };
    const collected = {
      poets: new Map([['horn', horn]]),
      works: new Map(),
      person_or_keyword_refs: new Map([
        ['horn', { mention: ['anden2026071901'], translation: [] }],
      ]),
    };

    const dirtyPoetIds = build_poets_json(collected);

    expect(dirtyPoetIds).toEqual(new Set(['horn']));
    expect(horn.has_mentions).toBe(true);
  });

  it('skriver ikke side-API igen, når has_mentions er uændret', () => {
    const horn = { id: 'horn', has_mentions: false };
    fileExists.mockImplementation(
      filename => filename === 'public/api/horn.json'
    );
    const collected = {
      poets: new Map([['horn', horn]]),
      works: new Map(),
      person_or_keyword_refs: new Map(),
    };

    const dirtyPoetIds = build_poets_json(collected);

    expect(dirtyPoetIds).toEqual(new Set());
    expect(writeJSON).not.toHaveBeenCalled();
    expect(writeCachedJSON).toHaveBeenCalledWith(
      'collected.poets',
      Array.from(collected.poets)
    );
  });

  it('viderefører nationality til digterens JSON-API', () => {
    const runeberg = { id: 'runeberg', country: 'un', nationality: 'fi' };
    build_poets_json({
      poets: new Map([['runeberg', runeberg]]),
      works: new Map(),
      person_or_keyword_refs: new Map(),
    });
    expect(writeJSON).toHaveBeenCalledWith('public/api/runeberg.json',
      expect.objectContaining({ country: 'un', nationality: 'fi' }));
  });
});
