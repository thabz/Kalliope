jest.mock('../tools/libs/caching.js', () => ({
  isFileModified: jest.fn(() => false),
  loadCachedJSON: jest.fn(() => null),
  writeCachedJSON: jest.fn(),
  force_reload: false,
  markFileDirty: jest.fn(),
}));

import { markFileDirty } from '../tools/libs/caching.js';
import {
  build_textrefs,
  collectTextRefs,
  extractTextRefs,
  markChangedTextRefDestinationsDirty,
  referenceSourceFilesForText,
} from '../tools/build-static/textrefs.js';

describe('text refs', () => {
  beforeEach(() => {
    markFileDirty.mockClear();
  });

  it.each([
    ['a title footnote', 'bagger', '1836', 'bagger2002121403', 'bagger2002121404'],
    ['an editorial note', 'boeghmfg', '1887', 'boeghmfg2026121374', 'winther2003041602'],
  ])('builds backlinks from %s', (_, poetId, workId, source, target) => {
    const refs = build_textrefs({
      poets: new Map([[poetId, {}]]),
      workids: new Map([[poetId, [workId]]]),
      texts: new Map(),
    });
    expect(refs.get(target)).toEqual({ mention: [source], translation: [] });
  });

  it('keeps continuation links out of mentions while retaining editorial references', () => {
    expect(extractTextRefs(`<text id="b" series-prev="a" series-next="c">
      <head><notes><note><a poem="d">Se også</a></note></notes></head>
    </text>`)).toEqual([{ toId: 'd', type: 'mention' }]);
  });

  it('groups ordinary refs and translations from xrefs', () => {
    expect(
      extractTextRefs(`
        <note>
          <xref poem="goethe2001111901"/>
          <xref type="translation" poem="goethe2001111902"/>
          <xref poem="goethe2001111903" type="translation"/>
          <a poem="goethe2001111904"/>
          <xref bible="bibeljohannes01,1"/>
          <a bible="bibeljohannes03,16">Joh 3,16</a>
        </note>
      `)
    ).toEqual([
      { toId: 'goethe2001111901', type: 'mention' },
      { toId: 'goethe2001111902', type: 'translation' },
      { toId: 'goethe2001111903', type: 'translation' },
      { toId: 'goethe2001111904', type: 'mention' },
      { toId: 'bibeljohannes01', type: 'mention' },
      { toId: 'bibeljohannes03', type: 'mention' },
    ]);
  });

  it('does not dirty destinations when source refs are unchanged', () => {
    const refs = new Map([
      ['target1', { mention: ['source1'], translation: [] }],
    ]);
    const collected = {
      texts: new Map([
        ['target1', { poetId: 'target-poet', workId: 'target-work' }],
      ]),
    };

    markChangedTextRefDestinationsDirty(refs, refs, collected);

    expect(markFileDirty).not.toHaveBeenCalled();
  });

  it('dirties only the destination whose source ref was removed', () => {
    const before = new Map([
      ['target1', { mention: ['source1'], translation: [] }],
      ['target2', { mention: ['source2'], translation: [] }],
    ]);
    const after = new Map([
      ['target2', { mention: ['source2'], translation: [] }],
    ]);
    const collected = {
      texts: new Map([
        ['target1', { poetId: 'target-poet', workId: 'target-work' }],
        ['target2', { poetId: 'other-poet', workId: 'other-work' }],
      ]),
    };

    markChangedTextRefDestinationsDirty(before, after, collected);

    expect(markFileDirty).toHaveBeenCalledTimes(1);
    expect(markFileDirty).toHaveBeenCalledWith(
      'fdirs/target-poet/target-work.xml'
    );
  });

  it('removes stale refs when a modified source no longer links to a target', () => {
    const refs = collectTextRefs(
      new Map([['fdirs/source/one.xml', []]])
    );

    expect(refs.has('target1')).toBe(false);
  });

  it('tracks the actual publication and author files behind mention and translation citations', () => {
    const collected = {
      textrefs: new Map([['target', { mention: ['mention'], translation: ['translation'] }]]),
      texts: new Map([
        ['mention', { poetId: 'bering', sourcePoetId: 'antologierdk', sourceWorkId: '1914' }],
        ['translation', { poetId: 'bording', workId: '1644' }],
      ]),
    };
    expect(referenceSourceFilesForText('target', collected)).toEqual([
      'fdirs/bering/info.xml', 'fdirs/antologierdk/1914.xml',
      'fdirs/bording/info.xml', 'fdirs/bording/1644.xml',
    ]);
    expect(referenceSourceFilesForText('unmentioned', collected)).toEqual([]);
  });
});
