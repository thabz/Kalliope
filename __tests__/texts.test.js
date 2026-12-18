import { groupLines } from '../pages/texts.js';

describe('poet text lists', () => {
  const roseLines = [
    { id: 'rose-old-castle', title: 'Rosen', firstline: 'Ved gamle Borg' },
    { id: 'rose-trees', title: 'Rosentræerne', firstline: 'Rosentræerne blomstre' },
    { id: 'rose-beautiful', title: 'Rosen', firstline: 'Du var langt mere skiøn og huld' },
  ];

  it('keeps identical titles together before longer titles', () => {
    const groups = groupLines(roseLines.map(line => ({ ...line })), 'titles', 'da');

    expect(groups.map(group => group.title)).toEqual(['R']);
    expect(groups[0].items.map(line => line.id)).toEqual([
      'rose-beautiful',
      'rose-old-castle',
      'rose-trees',
    ]);
  });

  it('sorts first lines before using titles to distinguish identical lines', () => {
    const lines = roseLines.map(line => ({
      id: line.id,
      title: line.firstline,
      firstline: line.title,
    }));
    const groups = groupLines(lines, 'firstlines', 'da');

    expect(groups[0].items.map(line => line.id)).toEqual([
      'rose-beautiful',
      'rose-old-castle',
      'rose-trees',
    ]);
  });

  it('uses ids only after both displayed lines compare equally', () => {
    const lines = [
      { id: 'a', title: 'Rosen', firstline: 'Blomsten A' },
      { id: 'z', title: 'Rosen', firstline: 'Blomsten' },
      { id: 'b', title: 'Rosen', firstline: 'Blomsten' },
    ];
    const groups = groupLines(lines, 'titles', 'da');

    expect(groups[0].items.map(line => line.id)).toEqual(['b', 'z', 'a']);
  });
});

describe('alphabetical sections in poet indexes', () => {
  it.each([
    ['ru', ['Ex ungue leonem', 'Черная шаль', 'Клеветникам России'], ['К', 'Ч', 'E']],
    ['ru', ['Й', 'Ж', 'И', 'Ё', 'Е'], ['Е', 'Ж', 'И', 'Й']],
    ['grc', ['Ω', 'Ἄ', 'Β', 'ἀ', 'Α\u0301'], ['Α', 'Β', 'Ω']],
    ['sv', ['Ö', 'Å', 'Ä', 'Z', 'Aa'], ['A', 'Z', 'Å', 'Ä', 'Ö']],
    ['da', ['Aa', 'Ö', 'Å', 'Z', 'Æ'], ['Z', 'Æ', 'Ø', 'Å']],
    ['is', ['Á', 'Æ', 'A', 'Ö', 'Þ'], ['A', 'Á', 'Þ', 'Æ', 'Ö']],
    ['fo', ['Ö', 'Ø', 'Ä', 'Æ', 'Á', 'Aa', 'Í', 'I', 'Ó', 'O', 'Ú', 'U', 'Ý', 'Y'],
      ['A', 'Á', 'I', 'Í', 'O', 'Ó', 'U', 'Ú', 'Y', 'Ý', 'Æ', 'Ø']],
    ['es', ['Ñ', 'N', 'Ó'], ['N', 'Ñ', 'O']],
    ['uk', ['Ї', 'І', 'Й', 'И'], ['И', 'І', 'Ї', 'Й']],
  ])('uses the %s alphabet for titles and first lines', (lang, values, expected) => {
    const lines = values.map(value => ({ title: value, firstline: value }));
    for (const type of ['titles', 'first']) {
      expect(groupLines(lines, type, lang).map(group => group.title)).toEqual(expected);
    }
  });

  it('uses the Faroese alphabet within a section, including medial aa and á', () => {
    const lines = ['Bá', 'Baa', 'Baz', 'Bb'].map(title => ({ title }));
    const [group] = groupLines(lines, 'titles', 'fo');
    expect(group.items.map(item => item.title)).toEqual(['Baz', 'Baa', 'Bá', 'Bb']);
  });

  it('interleaves Russian Ё and Е in dictionary order under Е', () => {
    const lines = ['Ель', 'Ёж', 'Еда'].map(title => ({ title }));
    const groups = groupLines(lines, 'titles', 'ru');
    expect(groups.map(group => group.title)).toEqual(['Е']);
    expect(groups[0].items.map(item => item.title)).toEqual(['Еда', 'Ёж', 'Ель']);
  });

  it('uses the text language within a monolingual section of a mixed index', () => {
    const lines = [
      { title: 'AÖ', lang: 'sv' },
      { title: 'AZ', lang: 'sv' },
      { title: 'AÅ', lang: 'sv' },
      { title: 'Ö', lang: 'sv' },
      { title: 'Örn', lang: 'da' },
    ];
    const groups = groupLines(lines, 'titles', 'da');
    expect(groups[0].items.map(item => item.title)).toEqual(['AZ', 'AÅ', 'AÖ']);
    expect(groups.map(group => group.title)).toEqual(expect.arrayContaining(['Ö', 'Ø']));
  });
});
