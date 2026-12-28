import {
  loadTrackedWorkFiles,
  trackedWorkFilenames,
} from '../../tools/libs/work-files.js';
import {
  checksForWorkXml,
  collectBodyLinkIssues,
  collectSourceAuthorIssues,
  collectAnthologySourceIssues,
  collectStandaloneFootnoteIssues,
  collectRepeatedTitleIssues,
  collectRedundantTextTitleMetadataIssues,
  collectSingleLineSubtitleIssues,
  collectShortTitleBlockIssues,
  collectSubtitleLinkIssues,
  collectTextStructureIssues,
  parseWorkXml,
} from '../../tools/work-validation.js';

describe('work corpus support', () => {
  it('discovers tracked work files from git output', () => {
    const execute = jest.fn(() => 'fdirs/poet/one.xml\nfdirs/poet/two.xml\n');

    expect(trackedWorkFilenames({ execute })).toEqual([
      'fdirs/poet/one.xml',
      'fdirs/poet/two.xml',
    ]);
    expect(execute).toHaveBeenCalledWith(
      'git',
      expect.arrayContaining(['grep', '-l', 'fdirs/*/*.xml']),
      { encoding: 'utf8' },
    );
  });

  it('loads each discovered work exactly once', () => {
    const readFile = jest.fn(filename => `<kalliopework file="${filename}"/>`);

    expect(loadTrackedWorkFiles({
      filenames: ['first.xml', 'second.xml'],
      readFile,
    })).toEqual([
      { content: '<kalliopework file="first.xml"/>', filename: 'first.xml' },
      { content: '<kalliopework file="second.xml"/>', filename: 'second.xml' },
    ]);
    expect(readFile).toHaveBeenCalledTimes(2);
  });

  it('only requests DOM parsing for relevant work checks', () => {
    expect(checksForWorkXml('<kalliopework/>')).toEqual({
      bodyLinks: false,
      facsimiles: false,
      pageBreaks: false,
      sourcePolicy: false,
      sources: false,
      textStructure: false,
    });
    expect(checksForWorkXml('<source\n pages="1-2"/>')).toEqual({
      bodyLinks: false,
      facsimiles: false,
      pageBreaks: false,
      sourcePolicy: true,
      sources: true,
      textStructure: false,
    });
    expect(checksForWorkXml('<pagebreaks/>')).toEqual({
      bodyLinks: false,
      facsimiles: false,
      pageBreaks: true,
      sourcePolicy: false,
      sources: false,
      textStructure: false,
    });
    expect(checksForWorkXml('<pb n="2"/>Tekst')).toEqual({
      bodyLinks: false,
      facsimiles: false,
      pageBreaks: true,
      sourcePolicy: false,
      sources: false,
      textStructure: false,
    });
    expect(checksForWorkXml('<source facsimile="scan.pdf"/>')).toEqual({
      bodyLinks: false,
      facsimiles: true,
      pageBreaks: false,
      sourcePolicy: true,
      sources: false,
      textStructure: false,
    });
    expect(checksForWorkXml('<a poem="text-id">Tekst</a>')).toEqual({
      bodyLinks: true,
      facsimiles: false,
      pageBreaks: false,
      sourcePolicy: false,
      sources: false,
      textStructure: false,
    });
  });

  it('rejects first lines on titled prose-only text bodies', () => {
    const xml = `
      <kalliopework>
        <text id="prose-text">
          <head><title>Titel</title><firstline>Første linje</firstline></head>
          <body><prose>Prosa</prose></body>
        </text>
      </kalliopework>
    `;

    expect(collectTextStructureIssues('work.xml', parseWorkXml(xml))).toEqual([
      'work.xml: text prose-text has a title and only <prose> in <body> and must not have <firstline> in <head>.',
    ]);
  });

  it('allows an untitled prose text to use its first line as its title', () => {
    const xml = `<kalliopework><text id="prose-text">
      <head><firstline>Første linje</firstline></head>
      <body><prose>Første linje i teksten.</prose></body>
    </text></kalliopework>`;

    expect(collectTextStructureIssues('work.xml', parseWorkXml(xml))).toEqual([]);
  });

  it('allows first lines when the body contains poetry', () => {
    const xml = `
      <kalliopework>
        <text id="poem-text">
          <head><title>Titel</title><firstline>Første linje</firstline></head>
          <body><poetry>Vers</poetry></body>
        </text>
      </kalliopework>
    `;

    expect(collectTextStructureIssues('work.xml', parseWorkXml(xml))).toEqual([]);
  });

  it('rejects single-line title blocks even with inline markup or footnotes', () => {
    const xml = `<kalliopework id="work">
      <workhead><titleblock><part type="main"><line><w>Titel</w></line></part></titleblock></workhead>
      <workbody><text id="poem"><head>
        <titleblock><part type="main"><line>Digt<footnote>Note</footnote></line></part></titleblock>
      </head></text></workbody>
    </kalliopework>`;

    expect(collectShortTitleBlockIssues('work.xml', parseWorkXml(xml))).toEqual([
      'work.xml: workhead work has a <titleblock> with fewer than three lines. Use ordinary title fields.',
      'work.xml: head poem has a <titleblock> with fewer than three lines. Use ordinary title fields.',
    ]);
  });

  it.each([
    '<part type="main"><line>A</line><line>B</line></part>',
    '<part type="main"><line>A</line></part><part type="sub"><line>B</line></part>',
    '<part type="main"><line>A</line></part><part type="sub"><p>B</p></part>',
  ])('rejects two lines across a title block: %s', parts => {
    const xml = `<kalliopework><workhead><titleblock>${parts}</titleblock></workhead></kalliopework>`;
    expect(collectShortTitleBlockIssues('work.xml', parseWorkXml(xml))).toHaveLength(1);
  });

  it.each([
    '<part type="main"><line>A</line><line>B</line><line>C</line></part>',
    '<part type="main"><line>A</line><line>B</line></part><part type="sub"><p>C</p></part>',
  ])('allows three lines across a title block: %s', parts => {
    const xml = `<kalliopework><workhead><titleblock>${parts}</titleblock></workhead></kalliopework>`;
    expect(collectShortTitleBlockIssues('work.xml', parseWorkXml(xml))).toEqual([]);
  });

  it('rejects single line wrappers in work and text subtitles', () => {
    const xml = `<kalliopework id="1732">
      <workhead><subtitle><line>Undertitel</line></subtitle></workhead>
      <workbody><text id="pastor-fido"><head>
        <subtitle>
          <!-- Kildens sceneangivelse -->
          <line>Act. I. Scen. I.<footnote>Kildens note.</footnote></line>
        </subtitle>
      </head></text></workbody>
    </kalliopework>`;

    expect(collectSingleLineSubtitleIssues('work.xml', parseWorkXml(xml))).toEqual([
      'work.xml: workhead 1732 has a <subtitle> with only one <line>; remove the <line> wrapper.',
      'work.xml: head pastor-fido has a <subtitle> with only one <line>; remove the <line> wrapper.',
    ]);
  });

  it('allows plain and multiline subtitles', () => {
    const xml = `<kalliopework id="1732">
      <workhead><subtitle>Undertitel<footnote>Kildens note.</footnote></subtitle></workhead>
      <workbody><text id="poem"><head>
        <subtitle><line>Violin</line><line>Anden Del</line></subtitle>
      </head></text></workbody>
    </kalliopework>`;

    expect(collectSingleLineSubtitleIssues('work.xml', parseWorkXml(xml))).toEqual([]);
  });

  it('rejects direct and nested subtitle links in text and work headers', () => {
    const xml = `<kalliopework id="work">
      <workhead><subtitle><line><a href="https://example.org">Link</a></line></subtitle></workhead>
      <text id="poem"><head><subtitle>Subtitle<footnote><xref poem="other"/></footnote></subtitle></head></text>
    </kalliopework>`;
    expect(collectSubtitleLinkIssues('work.xml', parseWorkXml(xml))).toEqual([
      'work.xml: work has <a> in <subtitle>; move the link to a note outside the subtitle.',
      'work.xml: poem has <xref> in <subtitle>; move the link to a note outside the subtitle.',
    ]);
  });

  it('allows subtitle typography and links in separate notes', () => {
    const xml = `<kalliopework><workhead><subtitle><i>Subtitle</i></subtitle>
      <notes><note><xref poem="other"/></note></notes></workhead></kalliopework>`;
    expect(collectSubtitleLinkIssues('work.xml', parseWorkXml(xml))).toEqual([]);
  });

  describe('repeated opening titles', () => {
    const check = (head, body) => collectRepeatedTitleIssues('work.xml', parseWorkXml(
      `<kalliopework><text id="sample"><head>${head}</head><body>${body}</body></text></kalliopework>`,
    ));
    const title = '<title>Das Grosse Vaterland</title>';

    it('catches the duplicated heading in Rejsebilleder but allows the opening sentence', () => {
      const sentence = 'Das grosse Vaterland! Ja, stort er det!';
      expect(check(title, `<prose>
DAS GROSSE VATERLAND
${sentence}</prose>`)).toHaveLength(1);
      expect(check(title, `<prose>${sentence}</prose>`)).toEqual([]);
    });

    it('checks formatted verse headings even when the first verse has its own metadata', () => {
      expect(check('<title>Høst</title><firstline>Nu kommer regnen</firstline>',
        '<poetry><pb n="2"/><center>HØST</center>\nNu kommer regnen</poetry>')).toHaveLength(1);
    });

    it('allows first lines used as titles and repetitions later in the text', () => {
      const firstline = '<firstline>Høst</firstline>';
      expect(check(firstline, '<poetry>Høst</poetry>')).toEqual([]);
      expect(check('<title>Høst!</title>' + firstline, '<poetry>Høst!</poetry>')).toEqual([]);
      expect(check('<title>Høst</title>', '<poetry>Regn\nHøst</poetry>')).toEqual([]);
    });
  });

  it('rejects redundant text title metadata', () => {
    const xml = `
      <kalliopework>
        <text id="duplicate-title">
          <head>
            <title>Titel</title>
            <toctitle>Titel</toctitle>
            <indextitle>Titel</indextitle>
            <linktitle>Titel</linktitle>
          </head>
        </text>
      </kalliopework>
    `;

    expect(
      collectRedundantTextTitleMetadataIssues('work.xml', parseWorkXml(xml)),
    ).toEqual([
      'work.xml: text duplicate-title has a redundant <toctitle> identical to <title>.',
      'work.xml: text duplicate-title has a redundant <indextitle> identical to <title>.',
      'work.xml: text duplicate-title has a redundant <linktitle> identical to <title>.',
    ]);
  });

  it('allows text title metadata that differs from the title', () => {
    const xml = `
      <kalliopework>
        <text id="distinct-title">
          <head>
            <title>Trykt titel</title>
            <toctitle>Kort titel</toctitle>
            <indextitle>Indekstitel</indextitle>
            <linktitle>Linktitel</linktitle>
          </head>
        </text>
      </kalliopework>
    `;

    expect(
      collectRedundantTextTitleMetadataIssues('work.xml', parseWorkXml(xml)),
    ).toEqual([]);
  });

  it.each([
    '<poetry>Vers <a poem="target"><i>mål</i></a></poetry>',
    '<prose>Prosa <w><xref poem="target"/></w></prose>',
    '<epigraph>Citat <a work="poet/work">værk</a></epigraph>',
  ])('rejects links directly in a text body: %s', bodyContent => {
    const xml = `
      <kalliopework>
        <text id="linked-text"><body>${bodyContent}</body></text>
      </kalliopework>
    `;

    expect(collectBodyLinkIssues('work.xml', parseWorkXml(xml))).toHaveLength(1);
  });

  it.each(['note', 'footnote'])('allows links inside <%s>', noteName => {
    const xml = `
      <kalliopework>
        <text id="linked-text">
          <body><prose>Prosa <${noteName}><xref poem="target"/></${noteName}></prose></body>
        </text>
      </kalliopework>
    `;

    expect(collectBodyLinkIssues('work.xml', parseWorkXml(xml))).toEqual([]);
  });
});


describe('standalone poetry footnotes', () => {
  const issuesFor = poetry => collectStandaloneFootnoteIssues(
    'work.xml',
    parseWorkXml(`<kalliopework><text id="poem"><body><poetry>${poetry}</poetry></body></text></kalliopework>`),
  );

  it.each(['note', 'footnote'])('detects a standalone <%s> despite layout markup', tag => {
    const issues = issuesFor(`Verslinje
<pb n="2"/><num>11</num><i><${tag}>En lang
note.</${tag}></i>
Næste verslinje`);
    expect(issues).toHaveLength(1);
    expect(issues[0]).toContain(`work.xml: text poem has a standalone <${tag}>`);
  });

  it('detects multiple markers on an otherwise empty line', () => {
    expect(issuesFor('Vers<br/><note>A</note> <footnote>B</footnote>')).toHaveLength(2);
  });

  it('allows attached notes with multiline contents and heading notes', () => {
    expect(issuesFor(`Et ord<footnote>En lang
note.</footnote> i verset.
<nonum><center>Overskrift<note>Forklaring</note></center></nonum>`)).toEqual([]);
  });

  it('detects a marker alone in a heading wrapper', () => {
    expect(issuesFor('<nonum><center><note>Forklaring</note></center></nonum>')).toHaveLength(1);
  });

  it('ignores metadata notes and comments', () => {
    const document = parseWorkXml(`<text id="poem"><head><notes><note>Metadata</note></notes></head><body><poetry>Vers
<!-- <footnote>Kommentar</footnote> --></poetry></body></text>`);
    expect(collectStandaloneFootnoteIssues('work.xml', document)).toEqual([]);
  });
});


describe('bibliographic source author consistency', () => {
  const check = (sources, author = 'digter', filename = 'fdirs/digter/1900.xml', body = '', type = 'poetry') =>
    collectSourceAuthorIssues(filename, parseWorkXml(
      `<kalliopework author="${author}" type="${type}"><workhead>${sources}</workhead><workbody>${body}</workbody></kalliopework>`,
    ));

  it('requires at least one author or translator ID to match for each work source', () => {
    expect(check('<source><title>Digte</title><author id="digter">Navn</author></source>')).toEqual([]);
    expect(check('<source><author id="anden">Medforfatter</author><author id="digter">Navn</author></source>')).toEqual([]);
    expect(check('<source><author id="tasso">Tasso</author><translator id="digter">Oversætter</translator></source>')).toEqual([]);
    expect(check('<source><author id="anden">Navn</author></source>')).toEqual([
      'fdirs/digter/1900.xml: source "default" has author/translator ids [anden] that do not match kalliopework/@author="digter".',
    ]);
    expect(check('<source id="bd1"><author id="digter">Navn</author></source><source id="bd2"><author id="anden">Navn</author><translator id="tredje">Navn</translator></source>')).toEqual([
      'fdirs/digter/1900.xml: source "bd2" has author/translator ids [anden, tredje] that do not match kalliopework/@author="digter".',
    ]);
  });

  it('does not accept an editor ID as an author or translator match', () => {
    expect(check('<source><author id="anden">Navn</author><editor id="digter">Udgiver</editor></source>')).toHaveLength(1);
  });

  it('allows legacy and anonymous sources and optional person IDs', () => {
    expect(check('<source>Navn: <i>Digte</i>.</source>')).toEqual([]);
    expect(check('<source><title>Digte</title></source>')).toEqual([]);
    expect(check('<source><title>Digte</title><author>Navn</author></source>')).toEqual([]);
    expect(check('<source><title>Digte</title><editor id="anden">Udgiver</editor></source>')).toEqual([]);
  });

  it('allows collection publications without an individual work author', () => {
    const source = '<source><translator id="oversaetter">Navn</translator></source>';
    expect(check(source, 'antologierdk', 'fdirs/antologierdk/1900.xml')).toEqual([]);
    expect(check(source, 'tidsskrifterdk', 'fdirs/tidsskrifterdk/1900.xml')).toEqual([]);
    expect(check(source, '', 'fdirs/samling/1900.xml', '', 'anthology')).toEqual([]);
    expect(check(source, 'digter', 'fdirs/digter/1900.xml', '', 'anthology')).toHaveLength(1);
    expect(check(source, '')).toEqual([]);
  });

  it('does not confuse a text source or a quoted author with the work source', () => {
    expect(check('<source><author id="digter">Navn</author></source>', 'digter', 'fdirs/digter/1900.xml',
      '<text author="anden"><head><source><author id="anden">Navn</author></source></head></text>',
    )).toEqual([]);
    expect(check('<source>Fritekst <note><author id="anden">Navn</author></note></source>')).toEqual([]);
  });
});

describe('anthology source requirements', () => {
  const source = '<source><title>Samling</title><editor>Samler</editor></source>';
  const check = (workSources, body = '', type = 'anthology', filename = 'fdirs/samling/1900.xml') =>
    collectAnthologySourceIssues(filename, parseWorkXml(
      `<kalliopework type="${type}"><workhead>${workSources}</workhead><workbody>${body}</workbody></kalliopework>`,
    ));

  it('uses the work type independently of its path or status', () => {
    expect(check(source)).toEqual([]);
    expect(check('', '', 'anthology')).toHaveLength(1);
    expect(check('', '', 'poetry', 'fdirs/antologierdk/1900.xml')).toEqual([]);
    expect(collectAnthologySourceIssues('fdirs/samling/1900.xml', parseWorkXml(
      '<kalliopework type="anthology" status="incomplete"/>',
    ))).toHaveLength(1);
  });

  it('rejects empty and legacy work sources', () => {
    expect(check('<source/>')).toHaveLength(1);
    expect(check('<source>Samler (udg.): <i>Samling</i>.</source>')).toHaveLength(1);
  });

  it('requires an editor on every work source', () => {
    expect(check(`${source}<source id="andet"><title>Anden udgave</title></source>`)).toEqual([
      'fdirs/samling/1900.xml: work source "andet" requires an editor.',
    ]);
    expect(check('<source><title>Samling</title><author>Forfatter</author><translator>Oversætter</translator></source>')).toHaveLength(1);
    expect(check('<source><title>Samling</title><editor id="samler" type="editor">Samler</editor><editor>Anden samler</editor></source>')).toEqual([]);
  });

  it('rejects malformed structured bibliographies', () => {
    for (const invalidSource of [
      '<source><editor>Samler</editor></source>',
      '<source><title>Samling</title><editor> </editor></source>',
      '<source><title>Samling</title><editor><i>Samler</i></editor></source>',
      '<source>Fritekst<title>Samling</title><editor>Samler</editor></source>',
    ]) {
      expect(check(invalidSource)).toHaveLength(1);
    }
  });

  it('allows inherited bibliographies but validates explicit text sources', () => {
    const text = textSource => `<text id="bidrag"><head>${textSource}</head><body/></text>`;
    expect(check(source, text('<source pages="1-2"/>'))).toEqual([]);
    expect(check(source, text('<source in="default" pages="1">\n </source>'))).toEqual([]);
    expect(check(source, text(source))).toEqual([]);
    expect(check(source, text('<source pages="1">Samler: <i>Samling</i>.</source>'))).toHaveLength(1);
    expect(check(source, text('<source><title>Anden samling</title></source>'))).toEqual([
      'fdirs/samling/1900.xml: text bidrag source requires an editor.',
    ]);
  });
});
