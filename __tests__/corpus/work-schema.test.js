import { execFileSync } from 'child_process';
import { trackedWorkFilenames } from '../../tools/libs/work-files.js';

describe('kalliopework RELAX NG schema', () => {
  const poetryWork = content => `
    <kalliopework id="1900" author="digter">
      <workhead><title>Digte</title><year>1900</year></workhead>
      <workbody>
        <text id="digter1900a">
          <head><firstline>Første linje</firstline></head>
          <body><poetry>${content}</poetry></body>
        </text>
      </workbody>
    </kalliopework>
  `;

  const validate = xml => execFileSync(
    'xmllint',
    ['--noout', '--relaxng', 'schemas/kalliopework.rng', '-'],
    { input: xml, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] },
  );

  const sourceWork = source => `<kalliopework id="1900" author="digter"><workhead><title>Digte</title><year>1900</year>${source}</workhead></kalliopework>`;

  it('accepts only explicit true publication flags on text occurrences', () => {
    const work = poetryWork('Første linje');
    const flagged = attributes => work.replace('<text ', `<text ${attributes} `);
    expect(() => validate(flagged('debut="true" first-print="true"'))).not.toThrow();
    expect(() => validate(flagged('debut="false"'))).toThrow();
    expect(() => validate(flagged('first-print="1"'))).toThrow();
    expect(() => validate(work.replace('<workhead>', '<workhead debut="true">'))).toThrow();
  });

  it('requires a calendar date for unsuccessful searches on text', () => {
    const dated = date => poetryWork('Vers').replace('<text ', `<text original-not-found-on="${date}" `);
    expect(() => validate(dated('2024-02-29'))).not.toThrow();
    expect(() => validate(dated('2025-02-29'))).toThrow();
    expect(() => validate(dated('2025-01-01Z'))).toThrow();
  });

  it('validates all tracked works', () => {
    const files = trackedWorkFilenames();
    expect(files.length).toBeGreaterThan(0);

    try {
      execFileSync(
        'xmllint',
        ['--noout', '--relaxng', 'schemas/kalliopework.rng', ...files],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
      );
    } catch (error) {
      const diagnostics = error.stderr?.split('\n')
        .filter(line => line.endsWith(' validates') === false).join('\n').trim();
      throw new Error(diagnostics === '' || diagnostics == null ? error.message : diagnostics);
    }
  });

  it('requires one content element after the head of every section', () => {
    const text = '<text id="digter1900a"><head><title>Vers</title></head><body><poetry>Vers</poetry></body></text>';
    const section = content => `<section><head><title>Januar</title></head>${content}</section>`;
    const work = content => sourceWork('').replace('</kalliopework>', `<workbody>${content}</workbody></kalliopework>`);
    const wrappedText = `<content>${text}</content>`;

    expect(() => validate(work(section(wrappedText)))).not.toThrow();
    expect(() => validate(work(section(text)))).toThrow();
    expect(() => validate(work(section('')))).toThrow();
    expect(() => validate(work(section(wrappedText + '<content/>')))).toThrow();
    expect(() => validate(work(section(`<content>${section(wrappedText)}</content>`)))).not.toThrow();
    expect(() => validate(work(section(`<content>${section(text)}</content>`)))).toThrow();
  });

  it('accepts physical page counting and an explicit correction to a printed page number', () => {
    expect(() => validate(sourceWork('<pagebreaks count-by="facsimile"/>'))).not.toThrow();
    expect(() => validate(poetryWork('Ord<pb n="101" corrected-n="201" facs="253.jpg"/>ord'))).not.toThrow();
    expect(() => validate(sourceWork('<source pages="610-613" first-n="630" facsimile-pages="663-666"/>'))).not.toThrow();
  });

  it('rejects unsupported page counting modes and non-positive corrected page numbers', () => {
    expect(() => validate(sourceWork('<pagebreaks count-by="unknown"/>'))).toThrow();
    for (const value of ['0', '-1', '201.5', 'abc']) {
      expect(() => validate(poetryWork(`<pb n="101" corrected-n="${value}" facs="253.jpg"/>Ord`))).toThrow();
    }
  });

  it('accepts a positive sort-order and rejects non-positive values', () => {
    expect(() => validate(sourceWork('').replace('<kalliopework ', '<kalliopework sort-order="10" '))).not.toThrow();
    for (const value of ['0', '-1', '1.5', 'abc']) {
      expect(() => validate(sourceWork('').replace('<kalliopework ', `<kalliopework sort-order="${value}" `))).toThrow();
    }
  });

  it('accepts catalogue identifiers with independent qualifiers and repeated types', () => {
    const xml = poetryWork('Vers').replace('<head>', '<head><identifiers>' +
      '<dgf-id variant="B" witness="b">5</dgf-id>' +
      '<dv-id>59</dv-id><dgf-id appendix="c">149</dgf-id>' +
      '<dgf-id witness="b">8</dgf-id><ccf-id part="II" variant="Ab">1</ccf-id>' +
      '<wikidata>Q123</wikidata></identifiers>');
    expect(() => validate(xml)).not.toThrow();
  });

  it.each([
    '<dgf-id>0</dgf-id>', '<dgf-id>01</dgf-id>', '<dv-id>-1</dv-id>',
    '<dv-id>1.5</dv-id>', '<dgf-id>DgF 5</dgf-id>', '<dgf-id> 5</dgf-id>',
    '<dgf-id/>', '<dgf-id variant="">5</dgf-id>', '<dgf-id appendix=" ">5</dgf-id>',
    '<dgf-id bogus="B">5</dgf-id>', '<ccf-id>0</ccf-id>',
    '<ccf-id part=" " variant="Ab">1</ccf-id>', '<dgf-id part="II">1</dgf-id>', '<isbn>1</isbn>',
  ])('rejects malformed text identifiers: %s', identifier => {
    expect(() => validate(poetryWork('Vers').replace('<head>', `<head><identifiers>${identifier}</identifiers>`))).toThrow();
  });

  it('accepts right margin text and rejects unsupported sides', () => {
    expect(() => validate(poetryWork('<margin side="right"><i>Gen. VII.</i></margin>Vers'))).not.toThrow();
    expect(() => validate(poetryWork('<margin side="above">Gen. VII.</margin>Vers'))).toThrow();
  });

  it('accepts documented quotation margins', () => {
    expect(() => validate(poetryWork(
      '<blockquote left="10%" right="0">Citat med <i>kursiv</i>.</blockquote>',
    ))).not.toThrow();
  });

  it('accepts documented strikethrough markup', () => {
    expect(() => validate(poetryWork(
      'Vers med <strike>tekstkritisk forkastet</strike> ord.',
    ))).not.toThrow();
  });

  it('rejects obsolete overline markup', () => {
    expect(() => validate(poetryWork('h<o>a</o>ns'))).toThrow();
  });

  it.each(['poetry', 'prose'])('accepts a historical fraction date in %s and nested emphasis', block => {
    const xml = poetryWork(
      'Brev af <sup>4</sup>/<sub>12</sub> 1861, <i><sup>4</sup>/<sub>12</sub></i>.',
    ).replace('<poetry>', `<${block}>`).replace('</poetry>', `</${block}>`);
    expect(() => validate(xml)).not.toThrow();
  });

  it('validates structured sources, repeated people and legacy sources', () => {
    for (const source of [
      '<source><title>Digte</title></source>',
      '<source><author realname="Navn">Pseudonym</author><title>Digte</title></source>',
      '<source><author id="digter" realname="Navn">Pseudonym</author><title>Digte</title></source>',
      '<source><title>Antologi</title><editor type="editor">A</editor><editor>B</editor></source>',
      '<source><author id="digter">Navn</author><editor>A</editor><title>Digte</title><editor id="anden">B</editor><translator>C</translator><edition>2. udgave</edition><volume>1</volume><place>København</place><publisher>Forlag</publisher><printer>Trykkeri</printer><year>[1900]</year><identifiers><kb-alma>123</kb-alma></identifiers></source>',
      '<source><title>Nytaarsgave</title><editor>Simon Poulsen</editor><place>Kiøbenhavn</place><publisher>Simon Poulsen</publisher><printer>P. Poulsen</printer><year>1802</year><publication-year>1801</publication-year></source>',
      '<source>Fritekst <i>titel</i>.</source>', '<source pages="1-2"/>',
    ]) expect(() => validate(sourceWork(source))).not.toThrow();
  });

  it.each([
    '<source><title/></source>', '<source><title>  </title></source>',
    '<source><editor>A</editor></source>',
    '<source><author realname="">Pseudonym</author><title>Digte</title></source>',
    '<source><author realname="   ">Pseudonym</author><title>Digte</title></source>',
    '<source><editor realname="Navn">Pseudonym</editor><title>Digte</title></source>',
    '<source><translator realname="Navn">Pseudonym</translator><title>Digte</title></source>',
    '<source>Fritekst<title>Digte</title></source>',
    '<source><title>Digte</title><year/></source>',
    '<source><title>Digte</title><title>Digte</title></source>',
    '<source><title>Digte</title><editor id="">A</editor></source>',
    '<source><title>Digte</title><editor type="edition">A</editor></source>',
    '<source><title>Digte</title><editor type="">A</editor></source>',
    '<source><title>Digte</title><translator type="editor">A</translator></source>',
    '<source><title>Digte</title><publication-year/></source>',
    '<source><title>Digte</title><publication-year>1801</publication-year><publication-year>1802</publication-year></source>',
  ])('rejects malformed bibliographic sources: %s', source => {
    expect(() => validate(sourceWork(source))).toThrow();
  });

  it('rejects hr elements in source poetry and prose', () => {
    expect(() => validate(poetryWork('<hr/>Første linje'))).toThrow();
    expect(() => validate(poetryWork('Første linje').replace(
      '<poetry>Første linje</poetry>',
      '<prose><hr/>Første linje</prose>',
    ))).toThrow();
  });

  it('requires head notes to use the notes wrapper', () => {
    const wrappedTextNote = poetryWork(
      'Første linje',
    ).replace(
      '<head><firstline>Første linje</firstline></head>',
      '<head><firstline>Første linje</firstline><notes><note>Redaktionel note.</note></notes></head>',
    );
    const directTextNote = wrappedTextNote.replace(
      '<notes><note>Redaktionel note.</note></notes>',
      '<note>Redaktionel note.</note>',
    );
    const wrappedWorkNote = wrappedTextNote.replace(
      '<workhead><title>Digte</title><year>1900</year></workhead>',
      '<workhead><title>Digte</title><year>1900</year><notes><note>Værknote.</note></notes></workhead>',
    );
    const directWorkNote = wrappedWorkNote.replace(
      '<notes><note>Værknote.</note></notes>',
      '<note>Værknote.</note>',
    );

    expect(() => validate(wrappedTextNote)).not.toThrow();
    expect(() => validate(wrappedWorkNote)).not.toThrow();
    expect(() => validate(directTextNote)).toThrow();
    expect(() => validate(directWorkNote)).toThrow();
  });

  it('accepts type-specific identifiers on workhead, source and picture', () => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead>
          <title>Digte</title><year>1900</year>
          <source>Tekst <i>med markup</i><identifiers><kb-alma>A1</kb-alma><dbc-pid>P1</dbc-pid><openlibrary-edition>OL1M</openlibrary-edition></identifiers></source>
          <picture src="cover.jpg"><identifiers><wikidata>Q2</wikidata><smk>S1</smk><kid>K1</kid></identifiers></picture>
          <identifiers><wikidata>Q3</wikidata><dbc-work>work-of:1</dbc-work><openlibrary-work>OL1W</openlibrary-work><dansklitteraturshistorie-lex-dk>kapitel</dansklitteraturshistorie-lex-dk><runeberg-book>digte</runeberg-book></identifiers>
        </workhead>
      </kalliopework>
    `;

    expect(() => {
      execFileSync(
        'xmllint',
        ['--noout', '--relaxng', 'schemas/kalliopework.rng', '-'],
        { input: xml, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] },
      );
    }).not.toThrow();
  });

  it('rejects identifiers not allowed for source and picture', () => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead>
          <title>Digte</title><year>1900</year>
          <source><identifiers><oclc>1</oclc></identifiers></source>
        </workhead>
      </kalliopework>
    `;

    expect(() => {
      execFileSync(
        'xmllint',
        ['--noout', '--relaxng', 'schemas/kalliopework.rng', '-'],
        { input: xml, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] },
      );
    }).toThrow();
  });

  it('rejects the obsolete picture wikidata attribute', () => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead>
          <title>Digte</title><year>1900</year>
          <picture src="cover.jpg" wikidata="Q2"/>
        </workhead>
      </kalliopework>
    `;

    expect(() => {
      execFileSync(
        'xmllint',
        ['--noout', '--relaxng', 'schemas/kalliopework.rng', '-'],
        { input: xml, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] },
      );
    }).toThrow();
  });

  it('accepts page-break declarations and facsimile filenames', () => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead>
          <title>Digte</title>
          <year>1900</year>
          <pagebreaks/>
        </workhead>
        <workbody>
          <text id="digter1900a">
            <head><firstline>Første linje</firstline></head>
            <body><poetry>Første linje
<pb n="2" facs="019.jpg"/>Anden linje</poetry></body>
          </text>
        </workbody>
      </kalliopework>
    `;

    expect(() => {
      execFileSync(
        'xmllint',
        ['--noout', '--relaxng', 'schemas/kalliopework.rng', '-'],
        { input: xml, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }
      );
    }).not.toThrow();
  });

  it('accepts preserved model and manual proofreading attestations', () => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead>
          <title>Digte</title><year>1900</year>
          <proofreadings>
            <proofreading model="gpt-5.6-sol" datetime="2026-09-01T21:00:00+02:00"/>
            <proofreading model="future-model" datetime="2027-01-02T03:04:05Z"/>
            <proofreading reviewer="Jesper Christensen" datetime="2026-10-16T08:00:00+02:00"/>
          </proofreadings>
        </workhead>
      </kalliopework>
    `;

    expect(() => validate(xml)).not.toThrow();
  });

  it.each([
    '',
    '<proofreading datetime="2026-09-01T21:00:00+02:00"/>',
    '<proofreading model="gpt-5.6-sol"/>',
    '<proofreading model="" datetime="2026-09-01T21:00:00+02:00"/>',
    '<proofreading reviewer="" datetime="2026-10-16T08:00:00+02:00"/>',
    '<proofreading reviewer="Jesper Christensen"/>',
    '<proofreading model="gpt-6" reviewer="Jesper Christensen" datetime="2026-10-16T08:00:00+02:00"/>',
    '<proofreading model="gpt-5.6-sol" datetime="ikke-en-dato"/>',
    '<proofreading model="gpt-5.6-sol" datetime="2026-09-01T21:00:00+02:00" extra="nej"/>',
    '<proofreading model="gpt-5.6-sol" datetime="2026-09-01T21:00:00+02:00">tekst</proofreading>',
  ])('rejects an invalid proofreading attestation: %s', proofreading => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead><title>Digte</title><year>1900</year><proofreadings>${proofreading}</proofreadings></workhead>
      </kalliopework>
    `;

    expect(() => validate(xml)).toThrow();
  });

  it('rejects proofreading attestations outside workhead', () => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead><title>Digte</title><year>1900</year></workhead>
        <workbody><proofreadings><proofreading model="gpt-5.6-sol" datetime="2026-09-01T21:00:00+02:00"/></proofreadings></workbody>
      </kalliopework>
    `;

    expect(() => validate(xml)).toThrow();
  });

  it('accepts metre analyses with confidence from zero to one', () => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead><title>Digte</title><year>1900</year></workhead>
        <workbody>
          <text id="digter1900a">
            <head><firstline>Første linje</firstline><metre><analysis pattern="iambic-pentameter" confidence="0.91"/><analysis pattern="hendecasyllabic" confidence="1"/></metre></head>
            <body><poetry>Første linje</poetry></body>
          </text>
        </workbody>
      </kalliopework>
    `;

    expect(() => validate(xml)).not.toThrow();
  });

  it('accepts compatible form analyses with bounded confidence', () => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead><title>Digte</title><year>1900</year></workhead>
        <workbody><text><head><form><analysis pattern="sonnet" confidence="0.99"/><analysis pattern="petrarchan-sonnet" confidence="0.96"/></form></head></text></workbody>
      </kalliopework>
    `;

    expect(() => validate(xml)).not.toThrow();
  });

  it.each(['-0.01', '1.01', 'sikker'])('rejects invalid form confidence %s', confidence => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead><title>Digte</title><year>1900</year></workhead>
        <workbody><text><head><form><analysis pattern="sonnet" confidence="${confidence}"/></form></head></text></workbody>
      </kalliopework>
    `;

    expect(() => validate(xml)).toThrow();
  });

  it('rejects an unknown form analysis pattern', () => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead><title>Digte</title><year>1900</year></workhead>
        <workbody><text><head><form><analysis pattern="fourteen-lines" confidence="0.9"/></form></head></text></workbody>
      </kalliopework>
    `;

    expect(() => validate(xml)).toThrow();
  });

  it.each(['-0.01', '1.01', 'sikker'])('rejects invalid metre confidence %s', confidence => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead><title>Digte</title><year>1900</year></workhead>
        <workbody><text><head><metre><analysis pattern="iambic-pentameter" confidence="${confidence}"/></metre></head></text></workbody>
      </kalliopework>
    `;

    expect(() => validate(xml)).toThrow();
  });

  it('accepts structure analysis with positive stanza lengths', () => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead><title>Digte</title><year>1900</year></workhead>
        <workbody>
          <text id="digter1900a">
            <head><firstline>Første linje</firstline><structure><analysis pattern="4-4-3-3" confidence="1.0"/></structure></head>
            <body><poetry>Første linje</poetry></body>
          </text>
        </workbody>
      </kalliopework>
    `;

    expect(() => validate(xml)).not.toThrow();
  });

  it('accepts one or more syllable analyses with bounded confidence', () => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead><title>Digte</title><year>1900</year></workhead>
        <workbody><text><head><syllables><analysis pattern="decasyllabic" confidence="0.94"/><analysis pattern="hendecasyllabic" confidence="0.81"/></syllables></head></text></workbody>
      </kalliopework>
    `;

    expect(() => validate(xml)).not.toThrow();
  });

  it.each(['4--4', '0-4', 'ABBA'])('rejects invalid structure pattern %s', pattern => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead><title>Digte</title><year>1900</year></workhead>
        <workbody><text><head><structure><analysis pattern="${pattern}" confidence="1"/></structure></head></text></workbody>
      </kalliopework>
    `;

    expect(() => validate(xml)).toThrow();
  });

  it.each(['-0.01', '1.01', 'sikker'])('rejects invalid structure confidence %s', confidence => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead><title>Digte</title><year>1900</year></workhead>
        <workbody><text><head><structure><analysis pattern="4-4" confidence="${confidence}"/></structure></head></text></workbody>
      </kalliopework>
    `;

    expect(() => validate(xml)).toThrow();
  });

  it.each(['-0.01', '1.01', 'sikker'])('rejects invalid syllable confidence %s', confidence => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead><title>Digte</title><year>1900</year></workhead>
        <workbody><text><head><syllables><analysis pattern="hendecasyllabic" confidence="${confidence}"/></syllables></head></text></workbody>
      </kalliopework>
    `;

    expect(() => validate(xml)).toThrow();
  });

  it('accepts a page break immediately before a canonical nonum line', () => {
    const xml = poetryWork(
      '<pb n="49" facs="055.jpg"/><nonum><center>2</center></nonum>',
    );

    expect(() => validate(xml)).not.toThrow();
  });

  it('accepts canonical nonum alignment with nested appearance markup', () => {
    const xml = poetryWork(
      '<nonum><right><small><i>F. H. Guldberg</i></small></right></nonum>',
    );

    expect(() => validate(xml)).not.toThrow();
  });

  it.each([
    '<right><nonum>Signatur</nonum></right>',
    '<nonum><small><right>Signatur</right></small></nonum>',
    '<nonum><right><center>Signatur</center></right></nonum>',
  ])('rejects non-canonical poetry line markup: %s', content => {
    expect(() => validate(poetryWork(content))).toThrow();
  });

  it('accepts bible references but rejects the obsolete bibel attribute', () => {
    const validXml = `
      <kalliopework id="1900" author="digter">
        <workhead><title>Digte</title><year>1900</year></workhead>
        <workbody>
          <text id="digter1900a">
            <head><firstline>Første linje</firstline></head>
            <body><poetry>Første linje<note><xref bible="bibeljohannes03,16"/></note></poetry></body>
          </text>
        </workbody>
      </kalliopework>
    `;
    const obsoleteXml = validXml.replace('bible=', 'bibel=');

    expect(() => {
      execFileSync(
        'xmllint',
        ['--noout', '--relaxng', 'schemas/kalliopework.rng', '-'],
        { input: validXml, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }
      );
    }).not.toThrow();

    expect(() => {
      execFileSync(
        'xmllint',
        ['--noout', '--relaxng', 'schemas/kalliopework.rng', '-'],
        { input: obsoleteXml, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }
      );
    }).toThrow();
  });

  it('accepts epigraph max-width and rejects epigraph styling attributes', () => {
    const baseXml = `
      <kalliopework id="1900" author="digter">
        <workhead><title>Digte</title><year>1900</year></workhead>
        <workbody>
          <text id="digter1900a">
            <head><firstline>Første linje</firstline></head>
            <body><epigraph max-width="70%" lang="de">Erste Zeile</epigraph></body>
          </text>
        </workbody>
      </kalliopework>
    `;
    const legacyXml = baseXml
      .replace('max-width="70%"', 'margin-left="30%"')
      .replace(' lang="de"', ' font-size="small" lang="de"');

    expect(() => {
      execFileSync(
        'xmllint',
        ['--noout', '--relaxng', 'schemas/kalliopework.rng', '-'],
        { input: baseXml, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }
      );
    }).not.toThrow();

    expect(() => {
      execFileSync(
        'xmllint',
        ['--noout', '--relaxng', 'schemas/kalliopework.rng', '-'],
        { input: legacyXml, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }
      );
    }).toThrow();
  });

  it('accepts multiple epigraphs before, within and after the main text', () => {
    const xml = poetryWork('Verslinje').replace(
      '<poetry>Verslinje</poetry>',
      '<epigraph>Første motto</epigraph><epigraph>Andet motto</epigraph>' +
      '<poetry>Første scene</poetry><epigraph>Scenens motto</epigraph>' +
      '<prose>Prosa</prose><poetry>Sidste scene</poetry>' +
      '<epigraph>Afsluttende motto</epigraph>',
    );

    expect(() => validate(xml)).not.toThrow();
  });

  it('rejects the retired quotation element', () => {
    const xml = poetryWork('Verslinje').replace(
      '<poetry>Verslinje</poetry>', '<quote>Gammelt motto</quote>',
    );

    expect(() => validate(xml)).toThrow();
  });

  it.each(['poetry', 'prose', 'epigraph'])('accepts a language on %s blocks with inline language overrides', blockName => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead><title>Tekster</title><year>1900</year></workhead>
        <workbody>
          <text id="digter1900a">
            <head><title>Latin og dansk</title></head>
            <body>
              <${blockName} lang="la">Nota. Inter omnes bestias.<footnote><span lang="da">En dansk forklaring.</span></footnote></${blockName}>
              <${blockName}>Dansk tekst med <span lang="la">Deo gratias.</span></${blockName}>
            </body>
          </text>
        </workbody>
      </kalliopework>
    `;

    expect(() => validate(xml)).not.toThrow();
  });

  it('rejects unsupported blocks directly in a text body', () => {
    const validXml = `
      <kalliopework id="1900" author="digter">
        <workhead><title>Digte</title><year>1900</year></workhead>
        <workbody>
          <text id="digter1900a">
            <head><firstline>Første linje</firstline></head>
            <body><prose>Første afsnit</prose><poetry>Første verslinje</poetry><epigraph>Citat</epigraph></body>
          </text>
        </workbody>
      </kalliopework>
    `;
    const invalidXml = validXml.replace('<poetry>', '<poem>').replace('</poetry>', '</poem>');

    expect(() => {
      execFileSync(
        'xmllint',
        ['--noout', '--relaxng', 'schemas/kalliopework.rng', '-'],
        { input: validXml, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }
      );
    }).not.toThrow();

    expect(() => {
      execFileSync(
        'xmllint',
        ['--noout', '--relaxng', 'schemas/kalliopework.rng', '-'],
        { input: invalidXml, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }
      );
    }).toThrow();
  });

  it('rejects the obsolete poem wrapper', () => {
    const xml = `
      <kalliopework id="1900" author="digter">
        <workhead><title>Digte</title><year>1900</year></workhead>
        <workbody>
          <poem id="digter1900a">
            <head><firstline>Første linje</firstline></head>
            <body><poetry>Første linje</poetry></body>
          </poem>
        </workbody>
      </kalliopework>
    `;

    expect(() => {
      execFileSync(
        'xmllint',
        ['--noout', '--relaxng', 'schemas/kalliopework.rng', '-'],
        { input: xml, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }
      );
    }).toThrow();
  });
});

describe('missing-text', () => {
  const validate = item => execFileSync('xmllint',
    ['--noout', '--relaxng', 'schemas/kalliopework.rng', '-'], {
      input: `<kalliopework id="1900" author="digter" status="incomplete"><workhead><title>Digte</title></workhead><workbody>${item}</workbody></kalliopework>`,
      stdio: 'pipe',
    });
  it('kræver sider ved manglende digitalisering og forfatter ved ophavsret', () => {
    const item = '<missing-text reason="facsimile" pages="158-159" issue="12"><title>Krigerfesten</title></missing-text>';
    expect(() => validate(item)).not.toThrow();
    expect(() => validate(item.replace(' pages="158-159"', ''))).toThrow();
    const copyright = item.replace('facsimile" pages="158-159', 'copyright" review-year="2032');
    expect(() => validate(copyright)).toThrow();
    expect(() => validate(copyright.replace('</title>', '</title><author id="a">A</author>'))).not.toThrow();
  });
});
