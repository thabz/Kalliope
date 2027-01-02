import {
  collectPoemLineQualityFindings,
  findCommonPoetryIndentationFindings,
  findTitleMetadataFindings,
  findLineLeadingPunctuationFindings,
  formatPoemLineIssue,
  findPoemLineFindingsInText,
} from '../../tools/text-quality-poem-lines.js';

const commonIndentationIssues = data =>
  findCommonPoetryIndentationFindings({
    file: 'fdirs/test/work.xml',
    data,
    context: undefined,
  });

const titleMetadataIssues = data =>
  findTitleMetadataFindings({
    file: 'fdirs/test/work.xml',
    data,
    context: undefined,
  });

describe('subtitle slash warnings', () => {
  const warnings = xml => titleMetadataIssues(xml).filter(issue => issue.rule === 'subtitle-slash');

  it.each(['subtitle', 'suptitle'])('warns about spaced slashes in %s', tag => {
    expect(warnings(`<text id="dedication"><head><${tag}>Til / Johannes V. Jensen</${tag}></head></text>`))
      .toEqual([expect.objectContaining({ textId: 'dedication', severity: 'warning' })]);
  });

  it('checks workheads, sections and individual subtitle lines', () => {
    expect(warnings('<kalliopework><workhead><subtitle>Et / værk</subtitle></workhead><workbody>' +
      '<section id="part"><head><suptitle>En / del</suptitle></head><content>' +
      '<text id="poem"><head><subtitle><line>En / linje</line><line>Anden linje</line></subtitle></head></text>' +
      '</content></section></workbody></kalliopework>').map(issue => issue.textId))
      .toEqual(['workhead', 'part', 'poem']);
  });

  it('ignores notes, title-page transcriptions and slashes without surrounding spaces', () => {
    expect(warnings('<kalliopework><workhead><pictures><picture><transcription>Et / titelblad</transcription></picture></pictures>' +
      '<subtitle>1913/1914<footnote>En / note</footnote></subtitle></workhead></kalliopework>')).toEqual([]);
  });

  it('keeps documented exceptions local and still warns about unexcepted children', () => {
    expect(warnings('<kalliopework ignore-tests="subtitle-slash"><workhead><subtitle>Et / værk</subtitle></workhead><workbody>' +
      '<section ignore-tests="subtitle-slash"><head><suptitle>En / del</suptitle></head><content>' +
      '<text id="child"><head><subtitle>Til / nogen</subtitle></head></text>' +
      '<text ignore-tests="subtitle-slash"><head><subtitle>Et / andet</subtitle></head></text>' +
      '</content></section></workbody></kalliopework>').map(issue => issue.textId)).toEqual(['child']);
  });
});

describe('duplicate footnote markers', () => {
  const markers = data => findPoemLineFindingsInText({ file: 'work.xml', data: `<body>${data}</body>` })
    .filter(issue => issue.rule === 'duplicate-footnote-marker');

  it.each(['Ord*)<footnote>Note', 'Ord **) <footnote>Note', 'Ord*)\n<footnote>Note', '<footnote editorial="true">*) Note'])(
    'flags %s', data => expect(markers(data + '</footnote>')).toHaveLength(1),
  );

  it('allows standalone markers, comments and ordinary footnotes', () => {
    expect(markers('*) Ord<footnote>Note</footnote><!-- *)<footnote> -->')).toEqual([]);
  });
});

describe('Check workfiles', () => {
  it.each(['title', 'toctitle', 'linktitle', 'indextitle'])(
    'rejects number-only %s even with another valid title field',
    field => {
      for (const number of ['I', 'II.', 'XIV', '1', '23)', '<num>II.</num>', '<num>I.</num>II', 'II<footnote>Note</footnote>']) {
        const otherTitle = field === 'title' ? '' : '<title>En rigtig titel</title>';
        const issues = titleMetadataIssues(`<text id="number"><head>${otherTitle}<${field}>${number}</${field}><firstline>En rigtig førstelinje</firstline></head></text>`);
        expect(issues.filter(issue => issue.rule === 'number-only-title')).toEqual([
          expect.objectContaining({ textId: 'number' }),
        ]);
      }
    },
  );

  it.each(['I Haven', 'IV Sange', '1836', '1984 og andre digte', '<num>II.</num>En titel'])(
    'allows a meaningful title: %s',
    title => {
      expect(titleMetadataIssues(`<text id="named"><head><title>${title}</title></head></text>`)
        .filter(issue => issue.rule === 'number-only-title')).toEqual([]);
    },
  );
  it.each([',', '.', ';', ':', '!', '?'])(
    'rejects a line starting with %s, including formatted and entity text',
    punctuation => {
      for (const content of [punctuation, `  <i>${punctuation}</i>`, `&#${punctuation.codePointAt(0)};`]) {
        const issues = findLineLeadingPunctuationFindings({
          file: 'fdirs/test/work.xml',
          data: `<text id="noisy"><head><subtitle><line>${content} Undertitel</line><line>Anden linje</line></subtitle></head></text>`,
        });
        expect(issues).toEqual([expect.objectContaining({
          rule: 'line-leading-punctuation', textId: 'noisy', line: 1,
        })]);
      }
    },
  );

  it.each(['Æbler', 'Én sang', '4 Sange', '„Citat“', '(I Hexametre)', '— Replik'])(
    'allows a line starting with letters, numbers or literary delimiters: %s',
    content => {
      expect(findLineLeadingPunctuationFindings({
        file: 'fdirs/test/work.xml',
        data: `<text id="valid"><head><subtitle><line><footnote>, note.</footnote>${content}</line><line>Anden linje</line></subtitle></head></text>`,
      })).toEqual([]);
    },
  );

  it('checks lines in work and section headings but ignores comments and ordinary verse', () => {
    const issues = findPoemLineFindingsInText({
      file: 'fdirs/test/work.xml',
      data: '<kalliopework><workhead><subtitle><line>, Værk</line></subtitle></workhead><workbody><section id="part"><head><suptitle><line>. Del</line></suptitle></head></section><!-- <line>, Kommentar</line> --><text id="verse"><body><poetry>\n, verslinje\n</poetry></body></text></workbody></kalliopework>',
      lang: 'da',
      shouldUseModernFrenchPunctuationSpacing: false,
    });
    expect(issues.filter(issue => issue.rule === 'line-leading-punctuation').map(issue => issue.textId)).toEqual(['workhead', 'part']);
  });

  it('ignores correction readings while still checking the surrounding text', () => {
    const data = '<text><body><poetry>God,<!-- Rettelsesark: ,] ∅ --> tekst\n<!-- Rettelsesark: Himmel] Himmmel -->\nFejl , her</poetry></body></text>';
    const issues = findPoemLineFindingsInText({ file: 'test.xml', data, lang: 'da', shouldUseModernFrenchPunctuationSpacing: false });
    expect(issues).toEqual([expect.objectContaining({ rule: 'space-before-comma-with-markup', line: 3 })]);
  });

  it('has no poem-line quality issues', () => {
    const findings = collectPoemLineQualityFindings();
    const warnings = findings.filter(issue => issue.severity === 'warning');
    if (warnings.length > 0) {
      console.warn(warnings.map(formatPoemLineIssue).join('\n'));
    }
    const issues = findings.filter(issue => issue.severity !== 'warning');
    if (issues.length > 0) {
      throw new Error(issues.map(formatPoemLineIssue).join('\n'));
    }
  });

  it('restores a parent exception after a nested text without exempting children or siblings', () => {
    const data = [
      '<kalliopework><workbody><text id="parent" ignore-tests="smaa"><body>',
      '<prose>blaaagtig</prose>',
      '<text id="child"><body><prose>',
      'blaaagtig',
      '</prose></body></text>',
      '<!-- </text> -->',
      '<prose>blaaagtig</prose>',
      '</body></text>',
      '<text id="sibling"><body><prose>',
      'blaaagtig',
      '</prose></body></text></workbody></kalliopework>',
    ].join('\n');
    const issues = findPoemLineFindingsInText({
      file: 'test.xml', data, lang: 'da', shouldUseModernFrenchPunctuationSpacing: false,
    });
    expect(issues.filter(issue => issue.rule === 'smaa').map(issue => issue.line)).toEqual([4, 10]);
  });

  it('allows mmm in a correction note marked with a closing bracket', () => {
    const issues = findPoemLineFindingsInText({
      file: 'fdirs/test/notes.xml',
      data: '<text id="note"><note>Himmel] Himmmel</note></text>',
      lang: 'da',
      shouldUseModernFrenchPunctuationSpacing: false,
    });

    expect(issues.filter((issue) => issue.rule === 'm-ellipsis')).toEqual([]);
  });

  it('still reports mmm in a note without a closing bracket', () => {
    const issues = findPoemLineFindingsInText({
      file: 'fdirs/test/notes.xml',
      data: '<text id="note"><note>Himmel Himmmel</note></text>',
      lang: 'da',
      shouldUseModernFrenchPunctuationSpacing: false,
    });

    expect(issues.filter((issue) => issue.rule === 'm-ellipsis')).toHaveLength(1);
  });

  it('does not let a closing bracket outside a note excuse mmm', () => {
    const issues = findPoemLineFindingsInText({
      file: 'fdirs/test/notes.xml',
      data: '<text id="note">Himmel] Himmmel</text>',
      lang: 'da',
      shouldUseModernFrenchPunctuationSpacing: false,
    });

    expect(issues.filter((issue) => issue.rule === 'm-ellipsis')).toHaveLength(1);
  });

  it.each(['', ' ', '\t'])('reports an empty firstline containing %j', blank => {
    const issues = findPoemLineFindingsInText({
      file: 'fdirs/test/firstline.xml',
      data: `<text id="firstline"><firstline>${blank}</firstline></text>`,
      lang: 'da',
      shouldUseModernFrenchPunctuationSpacing: false,
    });

    expect(issues.filter(issue => issue.rule === 'empty-firstline')).toHaveLength(
      1
    );
  });

  it.each([',', ';', ':'])('reports a firstline ending with %s', punctuation => {
    const issues = findPoemLineFindingsInText({
      file: 'fdirs/test/firstline.xml',
      data: `<text id="firstline"><firstline>En første linje${punctuation}</firstline></text>`,
      lang: 'da',
      shouldUseModernFrenchPunctuationSpacing: false,
    });

    expect(
      issues.filter(issue => issue.rule === 'firstline-trailing-punctuation')
    ).toHaveLength(1);
  });

  it('reports a firstline ending with a period', () => {
    const issues = findPoemLineFindingsInText({
      file: 'fdirs/test/firstline.xml',
      data: '<text id="firstline"><firstline>En første linje.</firstline></text>',
      lang: 'da',
      shouldUseModernFrenchPunctuationSpacing: false,
    });

    expect(
      issues.filter(issue => issue.rule === 'firstline-trailing-punctuation')
    ).toHaveLength(1);
  });

  it('allows a firstline containing spaced dots', () => {
    const issues = findPoemLineFindingsInText({
      file: 'fdirs/test/firstline.xml',
      data: '<text id="firstline"><firstline>Kløften lukker sig, og Stien slipper . . .</firstline></text>',
      lang: 'da',
      shouldUseModernFrenchPunctuationSpacing: false,
    });

    expect(
      issues.filter(issue => issue.rule === 'firstline-trailing-punctuation')
    ).toHaveLength(0);
  });

  it.each(['„', '»', '"', ',,', '— ', '... ', '(', '¡'])(
    'reports a firstline beginning with %s',
    punctuation => {
      const issues = findPoemLineFindingsInText({
        file: 'fdirs/test/firstline.xml',
        data: `<text id="firstline"><firstline>${punctuation}Første linje</firstline></text>`,
        lang: 'da',
        shouldUseModernFrenchPunctuationSpacing: false,
      });

      expect(
        issues.filter(issue => issue.rule === 'firstline-leading-punctuation')
      ).toHaveLength(1);
    }
  );

  it.each(['Æbler falder', 'Én rose', 'Ἐν ἀρχῇ', '4 Sange'])(
    'allows a firstline beginning with a Unicode letter or number: %s',
    firstline => {
      const issues = findPoemLineFindingsInText({
        file: 'fdirs/test/firstline.xml',
        data: `<text id="firstline"><firstline>${firstline}</firstline></text>`,
        lang: 'da',
        shouldUseModernFrenchPunctuationSpacing: false,
      });

      expect(
        issues.filter(issue => issue.rule === 'firstline-leading-punctuation')
      ).toHaveLength(0);
    }
  );

  it('reports a common removable indentation in a poem', () => {
    const issues = commonIndentationIssues(
      '<text id="shifted"><body><poetry>\n  Første\n    Anden\n  Tredje\n</poetry></body></text>',
    );

    expect(issues).toEqual([
      expect.objectContaining({
        rule: 'common-poetry-indentation',
        textId: 'shifted',
        line: 2,
      }),
    ]);
    expect(issues[0].description).toContain('2 columns');
  });

  it('checks verses after a note containing poetry without counting the note verses', () => {
    const plain = '<text id="shifted"><body><poetry>\n  Første\n    Anden\n  Tredje\n</poetry></body></text>';
    const annotated = plain.replace('Første',
      'Første<footnote><poetry>Citat uden indryk<br/>Et andet citat</poetry></footnote>');
    expect(commonIndentationIssues(annotated)).toEqual(commonIndentationIssues(plain));
  });

  it('retains an unindented main verse following a verse citation in a note', () => {
    const annotated = '<text id="relative"><body><poetry>\n  Første<footnote><poetry>Citat<br/>Citat</poetry></footnote>\nAnden\n</poetry></body></text>';
    expect(commonIndentationIssues(annotated)).toEqual([]);
  });

  it('allows one-column relative indentation when a verse line starts at zero', () => {
    const issues = commonIndentationIssues(
      '<text id="relative"><body><poetry>\nFørste\n Anden\nFørste igen\n</poetry></body></text>',
    );

    expect(issues).toEqual([]);
  });

  it('measures indentation after a page break', () => {
    const issues = commonIndentationIssues(
      '<text id="page"><body><poetry>\n  Første\n<pb n="2"/>  Anden\n</poetry></body></text>',
    );

    expect(issues).toHaveLength(1);
  });

  it('ignores notes and non-verse lines', () => {
    const issues = commonIndentationIssues(
      [
        '<text id="paratext"><body><poetry>',
        '<nonum><center>TALER</center></nonum>',
        '  Første<footnote>En note',
        'uden versindrykning</footnote>',
        '<wrap>Sceneanvisning</wrap>',
        '  Anden',
        '</poetry></body></text>',
      ].join('\n'),
    );

    expect(issues).toHaveLength(1);
    expect(issues[0].description).toContain('2 verse lines');
  });

  it('checks each text independently', () => {
    const issues = commonIndentationIssues(
      [
        '<text id="shifted"><body><poetry>',
        '  Første',
        '  Anden',
        '</poetry></body></text>',
        '<text id="baseline"><body><poetry>',
        'Første',
        '  Anden',
        '</poetry></body></text>',
      ].join('\n'),
    );

    expect(issues.map(issue => issue.textId)).toEqual(['shifted']);
  });

  it('does not infer a common indentation from a single verse line', () => {
    const issues = commonIndentationIssues(
      '<text id="single"><body><poetry>\n  Eneste linje\n</poetry></body></text>',
    );

    expect(issues).toEqual([]);
  });

  it('runs the common-indentation check through the corpus entry point', () => {
    const issues = findPoemLineFindingsInText({
      file: 'fdirs/test/work.xml',
      data:
        '<text id="shifted"><body><poetry>\n  Første\n  Anden\n</poetry></body></text>',
      lang: 'da',
      shouldUseModernFrenchPunctuationSpacing: false,
    });

    expect(
      issues.filter(issue => issue.rule === 'common-poetry-indentation'),
    ).toHaveLength(1);
  });

  it.each(['title', 'indextitle', 'linktitle'].flatMap(type =>
    ['w', 'i'].map(tag => [type, tag]),
  ))(
    'rejects %s containing %s even with plain alternative titles',
    (type, tag) => {
      const issues = titleMetadataIssues(
        `<text id="marked"><head><title>Titel</title><${type}>En <${tag}>titel</${tag}></${type}><indextitle>Indekstitel</indextitle><linktitle>Linktitel</linktitle></head></text>`,
      );

      expect(issues.filter(issue => issue.rule === 'title-markup')).toEqual([
        expect.objectContaining({ textId: 'marked', description: expect.stringContaining(type) }),
      ]);
    },
  );

  it.each(['title', 'toctitle', 'indextitle', 'linktitle'])(
    'rejects markup in %s on a text marked skip-index',
    type => {
      const issues = titleMetadataIssues(
        `<text id="skipped" skip-index="true"><head><${type}><b>Titel</b></${type}></head></text>`,
      );

      expect(issues.filter(issue => issue.rule === 'title-markup')).toHaveLength(1);
    },
  );

  it.each(['title', 'toctitle'])(
    'allows plain text, num and footnotes in %s',
    type => {
      const issues = titleMetadataIssues(
        `<text id="noted"><head><${type}><num>III.</num>Titel &amp; tekst<footnote>Note med <i>kursiv</i>.</footnote></${type}></head></text>`,
      );

      expect(issues).toEqual([]);
    },
  );

  it('allows w and i, including nested formatting, in toctitle', () => {
    const issues = titleMetadataIssues(
      '<text id="formatted"><head><title>Titel</title><toctitle><num>III.</num>En <w>spatieret <i>titel</i></w><footnote>Note med <i>kursiv</i>.</footnote></toctitle></head></text>',
    );

    expect(issues).toEqual([]);
  });

  it('rejects disallowed markup nested inside permitted toctitle formatting', () => {
    const issues = titleMetadataIssues(
      '<text id="nested"><head><title>Titel</title><toctitle><i>En <b>titel</b></i></toctitle></head></text>',
    );

    expect(issues.filter(issue => issue.rule === 'title-markup')).toHaveLength(1);
  });

  it.each(['indextitle', 'linktitle'])(
    'allows plain num prefixes but rejects footnotes in %s',
    type => {
      const plainIssues = titleMetadataIssues(
        `<text id="plain"><head><title>Titel</title><${type}><num>III.</num>Anden titel</${type}></head></text>`,
      );
      const notedIssues = titleMetadataIssues(
        `<text id="noted"><head><title>Titel</title><${type}>Anden titel<footnote>Note.</footnote></${type}></head></text>`,
      );

      expect(plainIssues).toEqual([]);
      expect(notedIssues.filter(issue => issue.rule === 'title-markup')).toHaveLength(1);
    },
  );

  it.each(['<w/>', '<num><w>III.</w></num>Titel', '<note>Note</note>'])(
    'rejects disallowed title markup: %s',
    title => {
      const issues = titleMetadataIssues(
        `<text id="marked"><head><title>${title}</title><indextitle>Indekstitel</indextitle></head></text>`,
      );

      expect(issues.filter(issue => issue.rule === 'title-markup')).toHaveLength(1);
    },
  );

  it('checks title markup in work and section headings', () => {
    const issues = titleMetadataIssues(
      '<kalliopework><workhead><title><w>Værk</w></title></workhead><workbody><section id="part"><head><title><i>Del</i></title></head></section></workbody></kalliopework>',
    );

    expect(issues.filter(issue => issue.rule === 'title-markup')).toEqual([
      expect.objectContaining({ textId: 'workhead' }),
      expect.objectContaining({ textId: 'part' }),
    ]);
  });

  it('reports title and toctitle markup independently', () => {
    const issues = titleMetadataIssues(
      '<text id="both"><head><title><w>Titel</w></title><toctitle><b>Indholdstitel</b></toctitle><indextitle>Indekstitel</indextitle></head></text>',
    );

    expect(issues.filter(issue => issue.rule === 'title-markup')).toHaveLength(2);
  });

  it.each(['Æbler', 'Én sang', '4 Sange'])(
    'allows an effective index title beginning with a Unicode letter or number: %s',
    indextitle => {
      const issues = titleMetadataIssues(
        `<text id="valid"><head><title>„Trykt titel“</title><indextitle>${indextitle}</indextitle></head></text>`,
      );

      expect(
        issues.filter(issue => issue.rule === 'index-title-leading-character'),
      ).toHaveLength(0);
    },
  );

  it('checks the part of title after num', () => {
    const issues = titleMetadataIssues(
      '<text id="numbered"><head><title><num>III.</num>„Trykt titel“</title></head></text>',
    );

    expect(
      issues.filter(issue => issue.rule === 'index-title-leading-character'),
    ).toHaveLength(1);
  });

  it('does not let a blank indextitle excuse an invalid title', () => {
    const issues = titleMetadataIssues(
      '<text id="fallback"><head><title>[Motto]</title><indextitle> </indextitle></head></text>',
    );

    expect(
      issues.filter(issue => issue.rule === 'index-title-leading-character'),
    ).toHaveLength(1);
  });

  it('does not check index titles on texts marked skip-index', () => {
    const issues = titleMetadataIssues(
      '<text id="skipped" skip-index="true"><head><title>[Motto]</title></head></text>',
    );

    expect(
      issues.filter(issue => issue.rule === 'index-title-leading-character'),
    ).toHaveLength(0);
  });

  it.each([
    ['linktitle', '<linktitle>»Citeret«</linktitle>'],
    ['indextitle', '<indextitle>»Citeret«</indextitle>'],
    ['title', '<title>»Citeret«</title>'],
    ['firstline', '<firstline>»Citeret«</firstline>'],
  ])('checks quotation marks in the effective %s fallback', (_type, fields) => {
    const issues = titleMetadataIssues(
      `<text id="quoted"><head>${fields}</head></text>`,
    );

    expect(
      issues.filter(issue => issue.rule === 'link-title-leading-guillemet'),
    ).toHaveLength(1);
  });

  it('allows a quoted firstline when a separate link title takes precedence', () => {
    const firstline = 'Verbrannt iſt dir dein Haus. „Verbrannt iſt nur das Holz.“';
    const issues = titleMetadataIssues(
      `<text id="rueckert"><head><title>Verbrannt iſt dir dein Haus</title><firstline>${firstline}</firstline></head></text>`,
    );

    expect(
      issues.filter(issue => issue.rule === 'link-title-leading-guillemet'),
    ).toHaveLength(0);
  });

  it('allows ordinary quotation marks when firstline becomes the effective link title', () => {
    const firstline = 'Verbrannt iſt dir dein Haus. „Verbrannt iſt nur das Holz.“';
    const issues = titleMetadataIssues(
      `<text id="rueckert"><head><firstline>${firstline}</firstline></head></text>`,
    );

    expect(
      issues.filter(issue => issue.rule === 'link-title-leading-guillemet'),
    ).toHaveLength(0);
  });

  it.each([
    '«Citeret»',
    '»Citeret«',
    '‹Citeret›',
    '›Citeret‹',
  ])('reports a leading link-title guillemet: %s', linktitle => {
    const issues = titleMetadataIssues(
      `<text id="quoted"><head><linktitle>${linktitle}</linktitle></head></text>`,
    );

    expect(
      issues.filter(issue => issue.rule === 'link-title-leading-guillemet'),
    ).toHaveLength(1);
  });

  it.each([
    '„Citeret“',
    '“Citeret”',
    '"Citeret"',
    ",,Citeret''",
    '‘Citeret’',
    "'Citeret'",
    'Citeret«',
    'Citeret»',
    'Citeret‹',
    'Citeret›',
    '† Mindedigt',
    '[Motto]',
    '(Til læseren)',
    'Hvor er du?',
    'Kom!',
    'Bort —',
    "Kaphyw'",
  ])(
    'allows non-quoting link-title punctuation: %s',
    linktitle => {
      const issues = titleMetadataIssues(
        `<text id="allowed" skip-index="true"><head><linktitle>${linktitle}</linktitle></head></text>`,
      );

      expect(issues).toEqual([]);
    },
  );

  it.each([' Linktitel', 'Linktitel ', 'Linktitel\t'])(
    'reports surrounding link-title whitespace: %j',
    linktitle => {
      const issues = titleMetadataIssues(
        `<text id="spaced"><head><linktitle>${linktitle}</linktitle></head></text>`,
      );

      expect(
        issues.filter(
          issue => issue.rule === 'link-title-surrounding-whitespace',
        ),
      ).toHaveLength(1);
    },
  );

  it.each(['title', 'indextitle', 'toctitle', 'breadcrumbtitle'])(
    'reports trailing punctuation in %s',
    titleType => {
      const issues = titleMetadataIssues(
        `<text id="punctuated"><head><${titleType}>Titel.</${titleType}></head></text>`,
      );

      expect(
        issues.filter(issue => issue.rule === 'title-trailing-punctuation'),
      ).toHaveLength(1);
    },
  );

  it.each(['indextitle', 'toctitle', 'breadcrumbtitle', 'linktitle', 'subtitle', 'suptitle'])(
    'rejects a trailing comma in %s even with a punctuation exemption',
    type => {
      const issues = titleMetadataIssues(`<text id="comma" ignore-tests="title-trailing-punctuation"><head><${type}>Titel,</${type}></head></text>`);
      expect(issues.filter(issue => issue.rule === 'title-trailing-punctuation')).toHaveLength(1);
    },
  );

  it.each(['.', ':', ';'])(
    'reports a title ending with %s',
    punctuation => {
      const issues = titleMetadataIssues(
        `<text id="punctuated"><head><title>Titel${punctuation}</title></head></text>`,
      );

      expect(
        issues.filter(issue => issue.rule === 'title-trailing-punctuation'),
      ).toHaveLength(1);
    },
  );

  it.each(['?', '!'])(
    'allows a title ending with %s',
    punctuation => {
      const issues = titleMetadataIssues(
        `<text id="allowed"><head><title>Titel${punctuation}</title></head></text>`,
      );

      expect(
        issues.filter(issue => issue.rule === 'title-trailing-punctuation'),
      ).toHaveLength(0);
    },
  );

  it.each(['toctitle', 'linktitle'])(
    'rejects a comma inherited from title by the effective %s',
    type => {
      const issues = titleMetadataIssues(
        '<text id="inherited" ignore-tests="title-trailing-punctuation"><head><title>Lida,</title></head></text>',
      );
      expect(issues.some(issue => issue.description.includes(`effective ${type}`))).toBe(true);
    },
  );

  it('allows a printed title comma when both display titles override it', () => {
    expect(titleMetadataIssues(
      '<text id="overridden"><head><title>Lida,</title><toctitle>Lida</toctitle><linktitle>Lida</linktitle></head></text>',
    )).toEqual([]);
  });

  it.each([
    '<firstline>Linje,</firstline>',
    '<title>Lina’s,<footnote>Note.</footnote></title>',
    '<title><num>I.</num>Lida,</title><toctitle/><linktitle/>',
  ])('checks inherited commas after title extraction: %s', fields => {
    const issues = titleMetadataIssues(`<text id="fallback"><head>${fields}</head></text>`);
    expect(issues.filter(issue => issue.rule === 'title-trailing-punctuation')).toHaveLength(2);
  });

  it('uses a clean index title as the link title fallback', () => {
    expect(titleMetadataIssues(
      '<text id="indexed"><head><title>Lida,</title><indextitle>Lida</indextitle><toctitle>Lida</toctitle></head></text>',
    )).toEqual([]);
  });

  it.each(['kalliopework', 'section'])(
    'checks inherited display-title commas on %s',
    type => {
      const head = type === 'kalliopework' ? 'workhead' : 'head';
      const issues = titleMetadataIssues(`<${type}><${head}><title>Titel,</title></${head}></${type}>`);
      expect(issues.filter(issue => issue.rule === 'title-trailing-punctuation')).toHaveLength(2);
    },
  );

  it.each(['Titel...', 'Titel.....', 'Titel . . .'])(
    'allows a title ending with an ellipsis: %s',
    title => {
      const issues = titleMetadataIssues(
        `<text id="ellipsis"><head><title>${title}</title></head></text>`,
      );

      expect(
        issues.filter(issue => issue.rule === 'title-trailing-punctuation'),
      ).toHaveLength(0);
    },
  );

  it('checks a work title', () => {
    const issues = titleMetadataIssues(
      '<kalliopework><workhead><title>Værktitel.</title></workhead></kalliopework>',
    );

    expect(
      issues.filter(issue => issue.rule === 'title-trailing-punctuation'),
    ).toEqual([expect.objectContaining({ textId: 'workhead' })]);
  });

  it('checks the title after a num prefix', () => {
    const issues = titleMetadataIssues(
      '<text id="numbered"><head><title><num>III.</num>Titel.</title></head></text>',
    );

    expect(
      issues.filter(issue => issue.rule === 'title-trailing-punctuation'),
    ).toHaveLength(1);
  });

  it('allows punctuation in a num-only title', () => {
    const issues = titleMetadataIssues(
      '<text id="numbered"><head><title><num>III.</num></title></head></text>',
    );

    expect(
      issues.filter(issue => issue.rule === 'title-trailing-punctuation'),
    ).toHaveLength(0);
  });

  it('ignores a trailing punctuation mark inside a footnote', () => {
    const issues = titleMetadataIssues(
      '<text id="noted"><head><title>Titel<footnote>Kildens titel.</footnote></title></head></text>',
    );

    expect(
      issues.filter(issue => issue.rule === 'title-trailing-punctuation'),
    ).toHaveLength(0);
  });

  it('reports punctuation before a trailing footnote', () => {
    const issues = titleMetadataIssues(
      '<text id="noted"><head><title>Titel.<footnote>Note</footnote></title></head></text>',
    );

    expect(
      issues.filter(issue => issue.rule === 'title-trailing-punctuation'),
    ).toHaveLength(1);
  });

  it('allows a text-local title punctuation exception', () => {
    const issues = titleMetadataIssues(
      '<kalliopework><workhead><title>Værk</title></workhead><workbody><text id="excepted" ignore-tests="title-trailing-punctuation"><head><title>Til C. R.</title></head></text><text id="sibling"><head><title>Søskende.</title></head></text></workbody></kalliopework>',
    );

    expect(
      issues.filter(issue => issue.rule === 'title-trailing-punctuation'),
    ).toEqual([expect.objectContaining({ textId: 'sibling' })]);
  });

  it('limits a work exception to the workhead', () => {
    const issues = titleMetadataIssues(
      '<kalliopework ignore-tests="title-trailing-punctuation"><workhead><title>Værk.</title></workhead><workbody><text id="child"><head><title>Tekst.</title></head></text></workbody></kalliopework>',
    );

    expect(
      issues.filter(issue => issue.rule === 'title-trailing-punctuation'),
    ).toEqual([expect.objectContaining({ textId: 'child' })]);
  });
});

describe('heading capitalization', () => {
  const findings = xml => titleMetadataIssues(xml).filter(issue => issue.rule === 'uppercase-heading');

  it.each(['title', 'subtitle', 'suptitle', 'indextitle', 'toctitle', 'linktitle', 'breadcrumbtitle'])(
    'rejects typographic capitals in %s despite a lowercase footnote', tag => {
      expect(findings(`<text id="caps"><head><${tag}><num>II.</num>HØST<footnote>En note.</footnote></${tag}></head></text>`))
        .toEqual([expect.objectContaining({ rule: 'uppercase-heading', textId: 'caps' })]);
    },
  );

  it.each(['DU', 'DIG', 'MIG'])('does not mistake the word %s for a numeral with an alphabetic suffix', title => {
    expect(findings(`<text><head><title>${title}</title></head></text>`)).toHaveLength(1);
  });

  it('checks each subtitle line, workheads and sections', () => {
    const xml = '<kalliopework><workhead><title>VÆRK</title></workhead><workbody>' +
      '<section id="part"><head><title>FRA VEJENE</title></head><content>' +
      '<text id="verse"><head><subtitle><line>TIL</line><line>Johannes V. Jensen</line></subtitle></head></text>' +
      '</content></section></workbody></kalliopework>';
    expect(findings(xml).map(issue => issue.textId)).toEqual(['workhead', 'part', 'verse']);
  });

  it.each(['Høst', 'Én Sang', 'A. O.', 'D. 103', 'VIII', 'II.', '123'])(
    'allows mixed case, initials and numbering: %s', title => {
      expect(findings(`<text><head><title>${title}</title></head></text>`)).toEqual([]);
    },
  );

  it('ignores source titles, title-page transcription, title blocks and ordinary verse', () => {
    expect(findings('<kalliopework><workhead><title>Værk</title><source><title>KILDE</title></source>' +
      '<pictures><picture><transcription>TITELBLAD</transcription></picture></pictures>' +
      '<titleblock><part><line>TITELBLOK</line></part></titleblock></workhead>' +
      '<workbody><text><head><title>Sang<footnote>FODNOTE</footnote></title></head>' +
      '<body><poetry>VERS</poetry></body></text></workbody></kalliopework>')).toEqual([]);
  });

  it('keeps exceptions local to the owning text, section or workhead', () => {
    expect(findings('<kalliopework ignore-tests="uppercase-heading"><workhead><title>NASA</title></workhead>' +
      '<workbody><section ignore-tests="uppercase-heading"><head><title>NASA</title></head><content>' +
      '<text id="child"><head><title>HØST</title></head></text>' +
      '<text id="excepted" ignore-tests="uppercase-heading"><head><title>NASA</title></head></text>' +
      '</content></section></workbody></kalliopework>').map(issue => issue.textId)).toEqual(['child']);
  });
});
