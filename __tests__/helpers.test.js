import { readFileSync } from 'node:fs';
import { htmlToXml } from '../tools/libs/helpers.js';
import { parseXMLFragment, safeGetInnerXML } from '../tools/build-static/xml.js';

const collected = {
  texts: new Map(),
  keywords: new Map(),
  dict: new Map(),
};

const lineTexts = html => htmlToXml(html, collected).map(([line]) => line);

describe('helpers', () => {
  describe('htmlToXml', () => {
    it('treats caption indentation around metadata comments as XML formatting', () => {
      const caption = `<!-- metadata checked -->
    <i>Skúli Thórdarson Thorlacius</i>, ca. 1795,
    akvarel og grafit på karton.
    <!-- Kilde og rettigheder. -->`;
      expect(htmlToXml(caption, collected, false, { blockType: 'picture' }))
        .toEqual([['<i>Skúli Thórdarson Thorlacius</i>, ca. 1795, akvarel og grafit på karton.', { num: 1, html: true }]]);
    });
    it.each(['right', 'center'])('keeps <%s> in a footnote from aligning the prose paragraph', tag => {
      const html = `grebes han ogsaa stærkt<footnote>En note. <${tag}>W.</${tag}></footnote>.`;
      expect(htmlToXml(html, collected)).toEqual([
        [html, { num: 1, html: true }],
      ]);
      expect(htmlToXml(`<${tag}>W.</${tag}>`, collected)).toEqual([
        ['W.', { num: 1, [tag]: true }],
      ]);
    });

    it.each(['center', 'right'])('preserves whole-line %s alignment after a page marker', tag => {
      const pb = '<pb n="94" facs="105.jpg"/>';
      expect(htmlToXml(`${pb}<nonum><${tag}>VI.</${tag}></nonum>`, collected, true)).toEqual([
        [`${pb}VI.`, { [tag]: true, html: true }],
      ]);
    });

    it.each(['center', 'right'])('preserves %s alignment with a trailing line break', tag => {
      const pb = '<pb n="247" facs="252.jpg"/>';
      expect(htmlToXml(`${pb}<${tag}><small>Humle.</small></${tag}><br/>`, collected, true)).toEqual([
        [`${pb}<small>Humle.</small><br/>`, { num: 1, [tag]: true, html: true }],
      ]);
    });

    it.each(['center', 'right'])('keeps adjacent %s elements valid', tag => {
      const xml = `<${tag}>Tekst</${tag}><${tag}></${tag}>`;
      expect(htmlToXml(xml, collected, true)).toEqual([
        [xml, { num: 1, html: true }],
      ]);
    });

    it('removes inline XML comments', () => {
      expect(lineTexts('Foraaret <!-- section title -->')).toEqual([
        'Foraaret',
      ]);
    });

    it('preserves word boundaries around inline XML comments', () => {
      expect(lineTexts('foo <!-- c --> bar')).toEqual(['foo bar']);
    });

    it('removes XML comment lines without leaving empty numbered lines', () => {
      expect(
        htmlToXml(
          'Første linje\n   <!-- metadata checked -->\nAnden linje',
          collected
        )
      ).toEqual([
        ['Første linje', { num: 1 }],
        ['Anden linje', { num: 2 }],
      ]);
    });

    it('removes multi-line XML comments without leaving comment fragments', () => {
      expect(
        htmlToXml(
          'Første linje\n' +
            '   <!-- metadata\n' +
            '        checked: 2026-07-16\n' +
            '        source verified -->\n' +
            'Anden linje',
          collected
        )
      ).toEqual([
        ['Første linje', { num: 1 }],
        ['Anden linje', { num: 2 }],
      ]);
    });

    it('makes a multi-line language span valid on every rendered line', () => {
      expect(
        lineTexts('<span lang="sv">första raden\nandra raden</span>')
      ).toEqual([
        '<span lang="sv">första raden</span>',
        '<span lang="sv">andra raden</span>',
      ]);
    });

    it.each(['center', 'right', 'wrap', 'w'])('balances a multi-line <%s> before it reaches the client', tag => {
      const xml = `<${tag}><w>Første linje</w><br/>\n<w>Anden linje</w></${tag}>`;
      const lines = htmlToXml(xml, collected, true, {
        workId: '1807', textId: 'test180701', blockType: 'poetry',
      });
      expect(lines.map(([fragment]) => fragment)).toEqual(tag === 'w' ? [
        '<w><w>Første linje</w><br/></w>',
        '<w><w>Anden linje</w></w>',
      ] : [
        '<w>Første linje</w><br/>',
        '<w>Anden linje</w>',
      ]);
    });

    it('validates prose, quotations, headings, notes and footnotes', () => {
      const contexts = ['prose', 'epigraph', 'heading', 'note', 'footnote'];
      contexts.forEach(blockType => {
        expect(() => htmlToXml('<broken>Første</other>', collected, false, {
          workId: '1807', textId: 'test180701', blockType,
        })).toThrow(new RegExp(`værk=1807, tekst=test180701, blok=${blockType}, linje=0:`));
      });
      expect(lineTexts('Tekst<note>Første\nAnden</note>')).toEqual([
        'Tekst<note>Første Anden</note>',
      ]);
    });

    it('keeps a multi-line footnote valid as one rendered line', () => {
      expect(
        lineTexts(
          'Verslinje<footnote>Første linje\n' +
            'anden <span lang="la"><i>linje</i></span>.</footnote>\n' +
            'Næste verslinje'
        )
      ).toEqual([
        'Verslinje<footnote>Første linje anden <span lang="la"><i>linje</i></span>.</footnote>',
        'Næste verslinje',
      ]);
    });

    it.each(['note', 'footnote'])('keeps poetry inside a %s separate from the main verse lines', tag => {
      const note = `<${tag}>Et citat: <poetry>Første citatlinje<br/>  Anden citatlinje</poetry></${tag}>`;
      const block = parseXMLFragment(`<poetry>Verslinje${note}\nNæste verslinje</poetry>`).documentElement;
      expect(htmlToXml(safeGetInnerXML(block), collected, true)
        .map(([fragment]) => fragment)).toEqual([
        `Verslinje${note}`,
        'Næste verslinje',
      ]);
    });

    it.each(['note', 'footnote'])('preserves verse lines, stanzas and indentation inside a multiline %s', tag => {
      const verses = '\nFørste citatlinje\n  Anden citatlinje\n\nTredje citatlinje\n';
      const block = parseXMLFragment(`<poetry>Verslinje<${tag}>Notens\nprosa <poetry lang="da">${verses}</poetry>\nMere prosa.</${tag}>\nNæste verslinje</poetry>`).documentElement;
      expect(htmlToXml(safeGetInnerXML(block), collected, true)).toEqual([
        [`Verslinje<${tag}>Notens prosa <poetry lang="da">Første citatlinje<br/>  Anden citatlinje<br/><br/>Tredje citatlinje</poetry> Mere prosa.</${tag}>`, { num: 1, html: true }],
        ['Næste verslinje', { num: 2 }],
      ]);
    });

    it('keeps a stanza number in a note from suppressing the main verse number', () => {
      const note = '<footnote><poetry>\n1.\nCitatlinje\n</poetry></footnote>';
      expect(htmlToXml(`1.\nVerslinje${note}\nNæste`, collected, true)).toEqual([
        ['<versenum>1.</versenum>', { html: true }],
        ['Verslinje<footnote><poetry>1.<br/>Citatlinje</poetry></footnote>', { num: 1, html: true }],
        ['Næste', { num: 2 }],
      ]);
    });

    it('preserves line indentation after a page break', () => {
      expect(
        lineTexts(
          '<pb n="18" facs="024.jpg"/>        andre drog fra borgen ned,'
        )
      ).toEqual([
        '<pb n="18" facs="024.jpg"/>' +
          '\u00a0'.repeat(16) +
          'andre drog fra borgen ned,',
      ]);
    });

    it('keeps escaped angle brackets as text for the browser XML parser', () => {
      expect(
        lineTexts('&lt;er røde af blodet af mænd, der dræbes,&gt;')
      ).toEqual(['&lt;er røde af blodet af mænd, der dræbes,&gt;']);
    });

    it('keeps ampersands escaped in generated XML fragments', () => {
      expect(lineTexts('A &amp; B')).toEqual(['A &amp; B']);
    });

    it.each([
      ['', ''], [' verses="3"', ', vers 3'], [' verses="3-5"', ', vers 3–5'],
      [' verses="15" target-verses="3"', ', vers 15'], [' target-verses="46ff"', ''],
    ])('renders verse labels outside links for %s', (attributes, label) => {
      const texts = new Map([['id', { title: 'Digt' }]]);
      const ref = `<xref poem="id"${attributes}/>`;
      const anchor = `<a poem="id"${attributes}>»Digt«</a>`;
      for (const link of [ref, anchor]) {
        const lines = htmlToXml(`Se ${link}.`, { ...collected, texts }, false, { editorial: true });
        expect(lines[0][0]).toBe(`Se ${anchor}${label}.`);
        expect(htmlToXml(`<footnote editorial="true">${link}</footnote>`, { ...collected, texts })[0][0])
          .toBe(`<footnote editorial="true">${anchor}${label}</footnote>`);
        expect(htmlToXml(link, { ...collected, texts })[0][0]).toBe(anchor);
      }
    });

    it('renders Bible xrefs as links', () => {
      expect(
        lineTexts('Se <xref bible="bibelmatt13,45-46"/>.')
      ).toEqual([
        'Se <a bible="bibelmatt13,45-46">Matt13,45-46</a>.',
      ]);
    });

    it('keeps numbered Bible book names separate from chapter numbers', () => {
      expect(
        lineTexts(
          '<xref bible="bibel1mose1"/>; ' +
          '<xref bible="bibel2korint05,17"/>'
        )
      ).toEqual([
        '<a bible="bibel1mose1">1 Mos1</a>; ' +
          '<a bible="bibel2korint05,17">2 Kor5,17</a>',
      ]);
    });

    it('preserves inline margin markers in prose', () => {
      expect(
        htmlToXml(
          'Før margin<margin>En margintekst.</margin> efter margin',
          collected,
          false,
        )
      ).toEqual([
        [
          'Før margin<margin>En margintekst.</margin> efter margin',
          { num: 1, html: true },
        ],
      ]);
    });

    it('keeps automatic numbers in the Rosenkrands block with references on pages 11–13', () => {
      const xml = readFileSync('fdirs/michael/1836.xml', 'utf8');
      const poetry = xml.match(/<poetry>([\s\S]*?)<\/poetry>/)[1].trim();
      const lines = htmlToXml(poetry, collected, true);
      expect(lines.filter(line => line[1]?.rightMargin != null)).toHaveLength(18);
      expect(lines.some(line => line[1]?.displayNum === 5)).toBe(true);
      expect(lines.some(line => line[1]?.margin != null)).toBe(false);
    });

    it('keeps automatic numbers with right margin text and inline typography', () => {
      const lines = htmlToXml('Et\nTo\nTre\nFire\n<margin side="right"><i>Gen. VII.</i></margin>Fem', collected, true);
      expect(lines[4]).toEqual(['Fem', { num: 5, displayNum: 5, rightMargin: '<i>Gen. VII.</i>' }]);
    });

    it.each(['<margin>Eget mærke</margin>', '<num>7</num>'])('preserves suppression for %s together with right margin text', marker => {
      const lines = htmlToXml(`${marker}Et\nTo\nTre\nFire\n<margin side="right">Gen. VII.</margin>Fem`, collected, true);
      expect(lines[4]).toEqual(['Fem', { num: 5, rightMargin: 'Gen. VII.' }]);
    });

    it('keeps page markers, alignment and unnumbered right margin lines', () => {
      expect(htmlToXml('<pb n="11" facs="023.jpg"/><margin side="right">Eze. XLII.</margin><nonum><center>Vers</center></nonum>', collected, true))
        .toEqual([['<pb n="11" facs="023.jpg"/>Vers', { rightMargin: 'Eze. XLII.', center: true, html: true }]]);
    });

    it('continues to extract margin markers from poetry lines', () => {
      expect(
        htmlToXml('<margin>Strofe 1.</margin>Første verslinje', collected, true)
      ).toEqual([['Første verslinje', { num: 1, margin: 'Strofe 1.' }]]);
    });
  });
});
