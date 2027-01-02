import { collectTranslationNoteIssues, originalSearchIssue } from '../../tools/translation-note-validation.js';
import { parseWorkXml } from '../../tools/work-validation.js';

const authors = new Map([
  ['original', { id: 'goethe', names: ['Johann Wolfgang von Goethe', 'Goethe'] }],
  ['anonymous', { id: 'anonymous', names: ['Anonymous'], anonymous: true }],
  ['second', { id: 'burns', names: ['Robert Burns', 'Burns'] }],
]);
const inspect = note => collectTranslationNoteIssues('work.xml', parseWorkXml(
  `<kalliopework><text id="translation"><head><notes>${note}</notes></head></text></kalliopework>`,
), id => authors.get(id));

describe('explanatory translation notes', () => {
  it.each([
    '<note editorial="true"><xref poem="original"/></note>',
    '<note editorial="true"> <xref type="translation" poem="original"/>. </note>',
  ])('rejects bare poem references: %s', note => {
    expect(inspect(note)).toHaveLength(1);
    expect(inspect(note)[0]).toContain('work.xml: translation:');
  });

  it.each([
    'Oversættelse af Goethes', 'Gendigtning af Goethe:',
    'Fri gendigtning af dele af Goethes', 'Efter Goethe',
    'De sidste ti vers bygger på Goethes',
    'Gendigtning af Johann Wolfgang von Goethes',
    'Oversættelse\n af  Goethes',
  ])('allows free wording and plain author names: %s', prefix => {
    expect(inspect(`<note editorial="true">${prefix} <xref type="translation" poem="original"/>.</note>`)).toEqual([]);
  });

  it.each([
    '<a poet="goethe">Goethes</a>',
    '<a person="goethe">Goethes</a>',
    '<xref person="goethe"/>',
    '<xref poet="goethe"/>',
    '<a href="https://example.org">Goethes</a>',
    '<a href="/da/works/goethe">Goethes</a>',
  ])('rejects clickable author names: %s', name => {
    expect(inspect(`<note editorial="true">Gendigtning af ${name} <xref type="translation" poem="original"/>.</note>`))
      .toEqual(expect.arrayContaining([expect.stringContaining('kun <xref')]));
  });

  it.each([
    '<xref keyword="romantikken"/>',
    'Burns’ <a poem="second">Digt</a>',
    '<a href="https://example.org/scan.pdf">↬</a>',
  ])('rejects other clickable references in translation notes: %s', link => {
    expect(inspect(`<note editorial="true">Efter Goethe <xref type="translation" poem="original"/>. Se ${link}.</note>`))
      .toEqual([expect.stringContaining('kun <xref')]);
  });

  it('preserves printed quotations and explicit cross-reference labels', () => {
    expect(inspect('<note><a poem="original">Jf. s. 22.</a></note>')).toEqual([]);
  });

  it('accepts line-specific references', () => {
    expect(inspect('<note editorial="true">Efter Goethe <xref type="translation" poem="original" verses="2-8"/>.</note>')).toEqual([]);
  });

  it('allows explanatory references to anonymous originals without inventing an author', () => {
    expect(inspect('<note editorial="true">Oversættelse af en skotsk folkevise <xref type="translation" poem="anonymous"/>.</note>')).toEqual([]);
  });

  it('requires the original author rather than any name', () => {
    expect(inspect('<note editorial="true">Oversættelse af Schillers <xref type="translation" poem="original"/>.</note>'))
      .toEqual([expect.stringContaining('mangler digternavn')]);
  });

  it.each(['Goethes', 'Af Goethe'])('requires an explanation beyond the name: %s', prefix => {
    expect(inspect(`<note editorial="true">${prefix} <xref type="translation" poem="original"/>.</note>`))
      .toEqual([expect.stringContaining('forklaring af relationen')]);
  });

  it('allows several originals, including different authors and apostrophe genitives', () => {
    expect(inspect('<note editorial="true">Gendigtning af Goethes <xref type="translation" poem="original"/> og Robert Burns’ <xref type="translation" poem="second"/>.</note>')).toEqual([]);
  });

  it('allows multiple links to texts by the same author', () => {
    expect(inspect('<note editorial="true">Gendigtning af Goethes <xref type="translation" poem="original"/> og <xref type="translation" poem="original"/>.</note>')).toEqual([]);
  });

  it('reports unresolved original authors', () => {
    expect(inspect('<note editorial="true">Oversættelse af Goethes <xref type="translation" poem="missing"/>.</note>'))
      .toEqual([expect.stringContaining('kan ikke finde forfatter')]);
  });

  it('requires names for all original authors', () => {
    expect(inspect('<note editorial="true">Gendigtning af Goethes <xref type="translation" poem="original"/> og <xref type="translation" poem="second"/>.</note>'))
      .toEqual([expect.stringContaining('Robert Burns')]);
  });

  it('does not mistake poem titles for surrounding prose or author names', () => {
    expect(inspect('<note editorial="true">Oversættelse af <a type="translation" poem="original">Goethes digt</a>.</note>'))
      .toEqual(expect.arrayContaining([expect.stringContaining('mangler digternavn')]));
  });

  it.each(['Originalen er ikke fundet.', ' ', '<i/>', '<xref poem="original"/>'])(
    'rejects content in unknown-original-by notes: %s', content => {
      expect(inspect(`<note editorial="true" unknown-original-by="goethe">${content}</note>`))
        .toEqual(['work.xml: translation: en note med unknown-original-by skal være tom.']);
    },
  );

  it('allows other notes and empty unknown-original-by notes', () => {
    expect(inspect('<note editorial="true">Se Goethes <xref poem="original"/>.</note><note unknown-original-by="goethe"/><!-- <note editorial="true"><xref poem="original"/></note> -->')).toEqual([]);
  });
});

describe('original text status', () => {
  const unknown = '<note unknown-original-by="goethe"/>';
  const linked = '<note>Efter Goethe <xref type="translation" poem="original"/></note>';
  const bibliography = '<note type="translation-source">Efter Goethe</note>';
  const check = (date, notes = '') => originalSearchIssue(parseWorkXml(
    `<text ${date == null ? '' : `original-not-found-on="${date}"`}><head><notes>${notes}</notes></head></text>`,
  ).documentElement);

  it('allows a search date alone or with unrelated notes', () => {
    expect(check('2024-02-29')).toBeNull();
    expect(check('2024-02-29', '<note>Anden note</note>')).toBeNull();
  });

  it.each(['', '2025-02-29', '2024-2-29', '2024-13-01'])('rejects invalid date %s', date => {
    expect(check(date)).toContain('YYYY-MM-DD');
  });

  it.each([unknown, linked, bibliography])('allows %s only without a search date', note => {
    expect(check(null, note)).toBeNull();
    expect(check('2024-02-29', note)).toContain('kun én');
  });

  it.each([linked, bibliography])('rejects unknown-original-by with %s', note => {
    expect(check(null, unknown + note)).toContain('kun én');
  });

  it('rejects a bibliographic source alongside a translation link', () => {
    expect(check(null, bibliography + linked)).toContain('kun én');
  });

  it('rejects both markers in the same note', () => {
    expect(check(null, linked.replace('<note>', '<note type="translation-source">'))).toContain('kun én');
  });

  it('validates nested texts independently', () => {
    const outer = parseWorkXml(
      `<text original-not-found-on="2024-01-01"><body><text><head><notes>${linked}${unknown}</notes></head></text></body></text>`,
    ).documentElement;
    expect(originalSearchIssue(outer)).toBeNull();
    expect(originalSearchIssue(outer.getElementsByTagName('text')[0])).toContain('kun én');
  });
});

describe('target poets in notes and footnotes', () => {
  it.each(['note', 'footnote'])('requires names only in editorial %s elements', tag => {
    for (const type of ['', ' type="translation"']) {
      const citation = attrs => inspect(`<${tag}${attrs}>Jf. <xref poem="original"${type}/>.</${tag}>`);
      expect(citation('')).toEqual([]);
      expect(citation(' editorial="false"')).toEqual([]);
      expect(citation(' editorial="true"')).toEqual([expect.stringContaining('mangler digternavn')]);
    }
  });

  it.each(['note', 'footnote'])('checks each named author in a %s', tag => {
    const issues = inspect(`<${tag} editorial="true">Se Goethes <xref poem="original"/> og <a poem="second">sangen</a>.</${tag}>`);
    expect(issues).toEqual([expect.stringContaining('Robert Burns')]);
  });

  it('accepts one name for several links and requires none for anonymous targets', () => {
    expect(inspect('<note editorial="true">Goethes <xref poem="original"/> og <xref poem="original,1-3"/>. Se også <xref poem="anonymous"/>.</note>')).toEqual([]);
  });

  it('uses the inherited poet, including a different author on a nested text', () => {
    const doc = parseWorkXml(`<kalliopework author="collection">
      <section author="goethe"><text id="a">
        <note editorial="true">Se <xref poem="original"/>.</note>
        <text id="b" author="burns"><footnote editorial="true">Se <xref poem="original"/>.</footnote></text>
      </text></section></kalliopework>`);
    const issues = collectTranslationNoteIssues('work.xml', doc, id => ({
      ...authors.get(id), noteName: 'Goethe',
    }));
    expect(issues).toEqual([expect.stringContaining('b: note mangler digternavn (Goethe)')]);
  });

  it('does not count a name from another note or a substring', () => {
    expect(inspect('<note editorial="true">Goethe</note><note editorial="true">Se Goethecitatet i <xref poem="original"/>.</note>'))
      .toEqual([expect.stringContaining('mangler digternavn')]);
  });

  it('reports unresolved targets instead of treating them as anonymous', () => {
    expect(inspect('<note editorial="true">Se <xref poem="missing"/>.</note>'))
      .toEqual([expect.stringContaining('kan ikke finde forfatter')]);
  });
});
