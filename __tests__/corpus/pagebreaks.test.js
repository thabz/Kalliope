import { collectPageBreakIssues } from '../../tools/work-validation.js';

describe('page-break markup', () => {
  const irregularWork = (markers, source = 'pages="176-180" facsimile-pages="10-12"') => `
    <kalliopework><workhead><pagebreaks count-by="facsimile"/></workhead>
    <workbody><text id="poem"><head><source ${source}/></head>
    <body><poetry>Begyndelse
${markers}
</poetry></body></text></workbody></kalliopework>`;

  it('counts actual physical transitions when printed pagination skips numbers', () => {
    expect(collectPageBreakIssues('work.xml', irregularWork(
      '<pb n="179" facs="010.jpg"/>Fortsættelse\n<pb n="180" facs="011.jpg"/>Slutning',
    ))).toEqual([]);
  });

  it('requires every physical page, including the correct endpoints, in facsimile counting mode', () => {
    for (const markers of [
      '<pb n="179" facs="010.jpg"/>Fortsættelse',
      '<pb n="179" facs="010.jpg"/>Fortsættelse\n<pb n="180" facs="012.jpg"/>Forkert side',
    ]) {
      expect(collectPageBreakIssues('work.xml', irregularWork(markers))).toContain(
        'work.xml: text poem must mark every physical transition in facsimile-pages="10-12" exactly once (parallel note streams may repeat a transition).',
      );
    }
  });

  it('requires a physical range even when a printed range or count exception exists', () => {
    const xml = irregularWork('<pb n="179" facs="010.jpg"/>Fortsættelse', 'pages="176-180"')
      .replace('<text id="poem">', '<text id="poem" ignore-tests="pagebreak-count">');
    expect(collectPageBreakIssues('work.xml', xml)).toContain(
      'work.xml: text poem requires a numeric facsimile-pages interval for count-by="facsimile".',
    );
  });

  it('allows parallel note streams to mark the same physical transition', () => {
    const xml = irregularWork('<pb n="179" facs="010.jpg"/>Fortsættelse<footnote>Note<pb n="179" facs="010.jpg"/>Notefortsættelse</footnote>\n<pb n="180" facs="011.jpg"/>Slutning');
    expect(collectPageBreakIssues('work.xml', xml)).toEqual([]);
  });

  it('orders explicitly corrected pagination while retaining the printed label', () => {
    const xml = irregularWork('<pb n="200" facs="020.jpg"/>A\n<pb n="101" corrected-n="201" facs="021.jpg"/>B\n<pb n="202" facs="022.jpg"/>C',
      'pages="199-202" facsimile-pages="20-23"');
    expect(collectPageBreakIssues('work.xml', xml)).toEqual([]);
    expect(collectPageBreakIssues('work.xml', xml.replace('n="202"', 'n="200"'))).toContain(
      'work.xml: pb/@n must not decrease within a text: 101 [201] before 200.',
    );
  });

  it('records a misprinted first-page label without inventing a boundary at text start', () => {
    const xml = irregularWork('<pb n="611" facs="663.jpg"/>A\n<pb n="612" facs="664.jpg"/>B\n<pb n="613" facs="665.jpg"/>C',
      'pages="610-613" first-n="630" facsimile-pages="663-666"');
    expect(collectPageBreakIssues('work.xml', xml)).toEqual([]);
    expect(collectPageBreakIssues('work.xml', xml.replace('n="611"', 'n="609"'))).toContain(
      'work.xml: pb/@n must not decrease within a text: 630 [610] before 609.',
    );
  });

  it('does not let physical counting hide a regression from the first printed page', () => {
    expect(collectPageBreakIssues('work.xml', irregularWork(
      '<pb n="101" facs="010.jpg"/>A\n<pb n="180" facs="011.jpg"/>B',
    ))).toContain('work.xml: pb/@n must not decrease within a text: 176 before 101.');
  });

  it.each([
    'pages="610-613" first-n="610" facsimile-pages="663-666"',
    'pages="610-613" first-n="abc" facsimile-pages="663-666"',
    'first-n="630" facsimile-pages="663-666"',
    'pages="610-613" first-n="630"',
  ])('rejects an ungrounded first-page correction: %s', source => {
    expect(collectPageBreakIssues('work.xml', irregularWork('', source))).toContain(
      'work.xml: source/@first-n requires a different Arabic first-page label, a nominal Arabic pages interval, and a facsimile-pages interval.',
    );
  });

  it.each([
    'n="101" corrected-n="101" facs="010.jpg"',
    'n="101" corrected-n="0" facs="010.jpg"',
    'n="101" corrected-n="0201" facs="010.jpg"',
    'n="101" corrected-n="abc" facs="010.jpg"',
    'n="ci" corrected-n="201" facs="010.jpg"',
    'corrected-n="201" facs="010.jpg"',
    'n="101" corrected-n="201"',
  ])('rejects an invalid pagination correction: %s', attributes => {
    expect(collectPageBreakIssues('work.xml', irregularWork(`<pb ${attributes}/>Ord`))).toContain(
      'work.xml: pb/@corrected-n requires a different positive Arabic number, an Arabic pb/@n, and a numeric pb/@facs.',
    );
  });

  it('requires indentation on a new page to follow the page break', () => {
    const xml = `<kalliopework><workbody><text><body><poetry>
    <pb n="2"/>Indrykket linje
</poetry></body></text></workbody></kalliopework>`;

    expect(collectPageBreakIssues('work.xml', xml)).toEqual([
      'work.xml:2: indentation before <pb n="2"/> belongs after the page break.',
    ]);
  });

  it('allows indentation after a page break', () => {
    const xml = `<kalliopework><workbody><text><body><poetry>
<pb n="2"/>    Indrykket linje
</poetry></body></text></workbody></kalliopework>`;

    expect(collectPageBreakIssues('work.xml', xml)).toEqual([]);
  });

  it('accepts a complete declaration even when the work has no page breaks', () => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead><title>Digte</title><year>1900</year><pagebreaks/></workhead>
        <workbody/>
      </kalliopework>
    `;

    expect(collectPageBreakIssues('work.xml', xml)).toEqual([]);
  });

  it.each(['text', 'section'])('allows a source-page transition in a %s heading footnote', entry => {
    const content = entry === 'text' ? '<body><poetry>Vers</poetry></body>' : '<content/>';
    const xml = `<kalliopework><workhead><pagebreaks/></workhead><workbody><${entry}><head><title>Digt<footnote>Første side<pb facs="002.jpg"/>Anden side</footnote></title></head>${content}</${entry}></workbody></kalliopework>`;
    expect(collectPageBreakIssues('work.xml', xml)).toEqual([]);
    const invalid = xml.replace('<footnote>', '').replace('</footnote>', '');
    expect(collectPageBreakIssues('work.xml', invalid)).toContain(
      'work.xml: <pb> must occur inside a text body.',
    );
  });

  it('counts text title blocks spanning pages before the first verse', () => {
    const xml = `<kalliopework><workhead><pagebreaks/></workhead><workbody>
      <text id="a"><head><title>Digt</title>
        <titleblock><part type="sub"><line>A</line><line>B</line>
          <line><pb n="2" facs="002.jpg"/>C</line></part></titleblock>
        <source pages="1-3"/>
      </head><body><poetry>Vers<pb n="3" facs="003.jpg"/>Slut</poetry></body></text>
    </workbody></kalliopework>`;
    expect(collectPageBreakIssues('work.xml', xml)).toEqual([]);
    expect(collectPageBreakIssues('work.xml', xml.replace('pages="1-3"', 'pages="1-2"')))
      .toContain('work.xml: text a with pages="1-2" requires 1 <pb> elements, but found 2.');
  });

  it('requires facs filenames on page breaks in declared works', () => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead><title>Digte</title><year>1900</year><pagebreaks/></workhead>
        <workbody>
          <text id="digter1900a"><head><firstline>Første linje</firstline></head>
            <body><poetry>Første linje\n<pb n="2"/>Anden linje</poetry></body>
          </text>
        </workbody>
      </kalliopework>
    `;

    expect(collectPageBreakIssues('work.xml', xml)).toContain(
      'work.xml: every <pb> requires a non-empty facs attribute.'
    );
  });

  it('requires page breaks to prefix same-line content', () => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead><title>Digte</title><year>1900</year><pagebreaks/></workhead>
        <workbody>
          <text id="digter1900a">
            <head><firstline>Første linje</firstline><source pages="11-12"/></head>
            <body><poetry>Første linje
<pb n="12" facs="019.jpg"/>
Anden linje</poetry></body>
          </text>
        </workbody>
      </kalliopework>
    `;

    expect(collectPageBreakIssues('work.xml', xml)).toContain(
      'work.xml:8: <pb n="12" facs="019.jpg"/> must prefix the first content on its source page on the same XML line.'
    );
  });

  it('allows page breaks before text, inline markup and word continuations', () => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead><title>Digte</title><year>1900</year><pagebreaks/></workhead>
        <workbody>
          <text id="digter1900a">
            <head><firstline>Første linje</firstline><source pages="11-14"/></head>
            <body><poetry>Første linje
<pb n="12" facs="019.jpg"/>Anden linje
<pb n="13" facs="020.jpg"/><span>Et fremhævet ord</span>
En linje fort<pb n="14" facs="021.jpg"/>sætter</poetry></body>
          </text>
        </workbody>
      </kalliopework>
    `;

    expect(collectPageBreakIssues('work.xml', xml)).toEqual([]);
  });

  it('requires one page break for each boundary in a page interval', () => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead><title>Digte</title><year>1900</year><pagebreaks/></workhead>
        <workbody>
          <text id="digter1900a">
            <head><firstline>Første linje</firstline><source pages="11-13"/></head>
            <body><poetry>Første linje
<pb n="12" facs="019.jpg"/>Anden linje</poetry></body>
          </text>
        </workbody>
      </kalliopework>
    `;

    expect(collectPageBreakIssues('work.xml', xml)).toContain(
      'work.xml: text digter1900a with pages="11-13" requires 2 <pb> elements, but found 1.'
    );
  });

  it('counts boundaries on unnumbered facsimile pages', () => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead><title>Digte</title><year>1900</year><pagebreaks/></workhead>
        <workbody>
          <text id="digter1900a">
            <head><firstline>Første linje</firstline><source facsimile-pages="6-8"/></head>
            <body><poetry>Første linje
<pb facs="006.jpg"/>Anden linje</poetry></body>
          </text>
        </workbody>
      </kalliopework>
    `;

    expect(collectPageBreakIssues('work.xml', xml)).toContain(
      'work.xml: text digter1900a with facsimile-pages="6-8" requires 2 <pb> elements, but found 1.'
    );
  });

  it('rejects abbreviated and otherwise uninterpretable page intervals', () => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead><title>Digte</title><year>1900</year><pagebreaks/></workhead>
        <workbody>
          <text id="digter1900a" ignore-tests="pagebreak-count">
            <head><firstline>Første linje</firstline><source pages="102-08"/></head>
            <body><poetry>Første linje</poetry></body>
          </text>
          <text id="digter1900b">
            <head><firstline>Anden linje</firstline><source pages="106-"/></head>
            <body><poetry>Anden linje</poetry></body>
          </text>
        </workbody>
      </kalliopework>
    `;

    expect(collectPageBreakIssues('work.xml', xml)).toEqual(
      expect.arrayContaining([
        'work.xml: text digter1900a has an uninterpretable pages value: 102-08.',
        'work.xml: text digter1900b has an uninterpretable pages value: 106-.',
      ])
    );
  });

  it('allows the pagebreak-count exception on a text or the complete work', () => {
    const textException = `
      <kalliopework id="1900" author="digter">
        <workhead><title>Digte</title><year>1900</year><pagebreaks/></workhead>
        <workbody>
          <text id="digter1900a" ignore-tests="pagebreak-count">
            <head><firstline>Første linje</firstline><source pages="102-108"/></head>
            <body><poetry>Første linje</poetry></body>
          </text>
        </workbody>
      </kalliopework>
    `;
    const workException = textException.replace(
      '<kalliopework id="1900" author="digter">',
      '<kalliopework id="1900" author="digter" ignore-tests="pagebreak-count">'
    ).replace(
      '<text id="digter1900a" ignore-tests="pagebreak-count">',
      '<text id="digter1900a">'
    );

    expect(collectPageBreakIssues('text.xml', textException)).toEqual([]);
    expect(collectPageBreakIssues('work.xml', workException)).toEqual([]);
  });

  it('allows the pagebreak-count exception for unpaginated source leaves', () => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead><title>Digte</title><year>1900</year><pagebreaks/></workhead>
        <workbody>
          <text id="digter1900a" ignore-tests="pagebreak-count">
            <head><firstline>Første linje</firstline><source facsimile-pages="9-12"/></head>
            <body><poetry><pb facs="009.jpg"/><pb facs="010.jpg"/>Første linje<pb facs="011.jpg"/>Anden linje</poetry></body>
          </text>
        </workbody>
      </kalliopework>
    `;

    expect(collectPageBreakIssues('text.xml', xml)).toEqual([]);
  });

  it('rejects page breaks in a text whose source covers one page', () => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead><title>Digte</title><year>1900</year><pagebreaks/></workhead>
        <workbody>
          <text id="digter1900a">
            <head><firstline>Første linje</firstline><source pages="11"/></head>
            <body><poetry>Første linje
<pb facs="019.jpg"/>Anden linje</poetry></body>
          </text>
        </workbody>
      </kalliopework>
    `;

    expect(collectPageBreakIssues('work.xml', xml)).toContain(
      'work.xml: text digter1900a with pages="11" requires 0 <pb> elements, but found 1.'
    );
  });

  it('accepts matching Arabic and Roman page intervals', () => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead><title>Digte</title><year>1900</year><pagebreaks/></workhead>
        <workbody>
          <text id="digter1900b">
            <head><firstline>Første linje</firstline><source pages="iii-v"/></head>
            <body><poetry>Første linje
<pb n="iv" facs="003.jpg"/>Anden linje
<pb n="v" facs="004.jpg"/>Tredje linje</poetry></body>
          </text>
          <text id="digter1900a">
            <head><firstline>Første linje</firstline><source pages="11–13"/></head>
            <body><poetry>Første linje
<pb n="12" facs="019.jpg"/>Anden linje
<pb n="13" facs="020.jpg"/>Tredje linje</poetry></body>
          </text>
        </workbody>
      </kalliopework>
    `;

    expect(collectPageBreakIssues('work.xml', xml)).toEqual([]);
  });

  it('allows printed pagination to restart between texts but rejects decreasing facsimile pages', () => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead><title>Digte</title><year>1900</year><pagebreaks/></workhead>
        <workbody>
          <text id="digter1900a">
            <head><firstline>Første linje</firstline><source pages="11-12"/></head>
            <body><poetry>Første linje
<pb n="12" facs="019.jpg"/>Anden linje</poetry></body>
          </text>
          <text id="digter1900b">
            <head><firstline>Første linje</firstline><source pages="20-21"/></head>
            <body><poetry>Første linje
<pb n="21" facs="030.jpg"/>Anden linje</poetry></body>
          </text>
          <text id="digter1900c">
            <head><firstline>Første linje</firstline><source pages="15-16"/></head>
            <body><poetry>Første linje
<pb n="16" facs="025.jpg"/>Anden linje</poetry></body>
          </text>
        </workbody>
      </kalliopework>
    `;

    expect(collectPageBreakIssues('work.xml', xml)).toEqual([
      'work.xml: pb/@facs must not decrease within one source: 030.jpg before 025.jpg.',
    ]);
  });

  it('allows facsimile page numbers to restart for a new source', () => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead>
          <title>Samlede værker</title><year>1900</year>
          <source id="bind1"/><source id="bind2"/><pagebreaks/>
        </workhead>
        <workbody>
          <text id="digter1900a">
            <head><firstline>Første linje</firstline><source in="bind1" pages="11-12"/></head>
            <body><poetry>Første linje
<pb n="12" facs="030.jpg"/>Anden linje</poetry></body>
          </text>
          <text id="digter1900b">
            <head><firstline>Første linje</firstline><source in="bind2" pages="7-8"/></head>
            <body><poetry>Første linje
<pb n="8" facs="017.jpg"/>Anden linje</poetry></body>
          </text>
        </workbody>
      </kalliopework>
    `;

    expect(collectPageBreakIssues('work.xml', xml)).toEqual([]);
  });

  it('uses a text source’s own facsimile when page numbers restart', () => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead><title>Digte</title><year>1900</year><pagebreaks/></workhead>
        <workbody>
          <text id="digter1900a">
            <head><source pages="385-386"/></head>
            <body><poetry>Første linje
<pb n="386" facs="390.jpg"/>Anden linje</poetry></body>
          </text>
          <text id="digter1900b">
            <head><source facsimile="supplement" facsimile-pages-num="2" facsimile-pages="1-2"/></head>
            <body><poetry>Første linje
<pb n="387" facs="001.jpg"/>Anden linje</poetry></body>
          </text>
          <text id="digter1900c">
            <head><source facsimile="supplement" facsimile-pages-num="2" facsimile-pages="1-2"/></head>
            <body><poetry>Første linje
<pb n="389" facs="000.jpg"/>Anden linje</poetry></body>
          </text>
        </workbody>
      </kalliopework>
    `;

    expect(collectPageBreakIssues('work.xml', xml)).toEqual([
      'work.xml: pb/@facs must not decrease within one source: 001.jpg before 000.jpg.',
    ]);
  });

  it('rejects decreasing printed page numbers within one text', () => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead><title>Digte</title><year>1900</year><pagebreaks/></workhead>
        <workbody>
          <text id="digter1900a">
            <head><firstline>Første linje</firstline><source pages="15-21"/></head>
            <body><poetry>Første linje
<pb n="21" facs="030.jpg"/>Anden linje
<pb n="16" facs="031.jpg"/>Tredje linje</poetry></body>
          </text>
        </workbody>
      </kalliopework>
    `;

    expect(collectPageBreakIssues('work.xml', xml)).toContain(
      'work.xml: pb/@n must not decrease within a text: 21 before 16.'
    );
  });

  it('applies the page-boundary count to standalone prose texts', () => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead><title>Digte</title><year>1900</year><pagebreaks/></workhead>
        <workbody>
          <prose id="digter1900a">
            <head><title>Forord</title><source pages="i-iii"/></head>
            <body><prose>Første afsnit
<pb n="ii" facs="001.jpg"/>Andet afsnit</prose></body>
          </prose>
        </workbody>
      </kalliopework>
    `;

    expect(collectPageBreakIssues('work.xml', xml)).toContain(
      'work.xml: text digter1900a with pages="i-iii" requires 2 <pb> elements, but found 1.'
    );
  });

});


describe('page breaks inside attached endnotes', () => {
  it('counts a shared main-text and footnote boundary once', () => {
    const xml = `<kalliopework><workhead><pagebreaks/></workhead><workbody><text id="poem"><head><source pages="XI-XII"/></head><body><prose>Biografs<footnote>Flens<pb n="XII" facs="020.jpg"/>burgi.</footnote> Vidnesbyrd, med udmærkede <pb n="XII" facs="020.jpg"/>Læregaver.</prose></body></text></workbody></kalliopework>`;
    expect(collectPageBreakIssues('work.xml', xml)).toEqual([]);
  });

  it('rejects repeated physical boundaries inside the same stream', () => {
    const xml = `<kalliopework><workhead><pagebreaks/></workhead><workbody><text id="poem"><head><source pages="1-2"/></head><body><prose>Først<pb n="2" facs="002.jpg"/>Andet<pb n="2" facs="002.jpg"/>Tredje</prose></body></text></workbody></kalliopework>`;
    expect(collectPageBreakIssues('work.xml', xml)).toContain(
      'work.xml: duplicate pb/@facs within one text stream: 002.jpg.',
    );
  });

  const xmlWith = notePages => `<kalliopework><workhead><pagebreaks/></workhead><workbody><text id="poem"><head><source pages="1-5"/></head><body><poetry>Vers<footnote>Slutnote${notePages}</footnote>
<pb n="2" facs="002.jpg"/>Næste vers
<pb n="3" facs="003.jpg"/>Sidste vers</poetry></body></text></workbody></kalliopework>`;

  it('checks a note independently of the main text pagination', () => {
    expect(collectPageBreakIssues('work.xml', xmlWith('<pb n="4" facs="004.jpg"/>Fortsat note<pb n="5" facs="005.jpg"/>Mere note'))).toEqual([]);
  });

  it('still rejects decreasing pages within a note', () => {
    const issues = collectPageBreakIssues('work.xml', xmlWith('<pb n="5" facs="005.jpg"/>Fortsat note<pb n="4" facs="004.jpg"/>Mere note'));
    expect(issues).toEqual([
      'work.xml: pb/@facs must not decrease within one source: 005.jpg before 004.jpg.',
      'work.xml: pb/@n must not decrease within a text: 5 before 4.',
    ]);
  });
});
