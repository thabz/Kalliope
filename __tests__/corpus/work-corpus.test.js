import { asterismIssues } from '../../tools/asterisms.js';
import { collectLinkedSourceIssues, sourceUrlLookup } from '../../tools/linked-source-validation.js';
import { hasSortingForLang } from '../../common/sorting.js';
import { collectTranslationNoteIssues, originalSearchIssue } from '../../tools/translation-note-validation.js';
import { discoverPoetFiles } from '../../tools/libs/poet-files.js';
import { execFileSync } from 'child_process';
import { existsSync, readFileSync } from 'fs';
import {
  formatWorkXml,
  structuralTagsOutsideColumnZero,
} from '../../tools/format-work-xml.js';
import {
  checksForWorkXml,
  collectBodyLinkIssues,
  collectEditorialTitleIssues,
  collectLinkTargetIssues,
  collectStandaloneFootnoteIssues,
  collectPageBreakIssues,
  repeatedTitleIssue,
  collectRedundantTextTitleMetadataIssues,
  collectSingleLineSubtitleIssues,
  collectShortTitleBlockIssues,
  collectSubtitleLinkIssues,
  collectSourcePolicyIssues,
  collectSourceStructureIssues,
  collectFacsimilePageSourceIssues,
  collectSourceAuthorIssues,
  collectAnthologySourceIssues,
  collectTextStructureIssues,
  parseWorkXml,
} from '../../tools/work-validation.js';
import { loadTrackedWorkFiles } from '../../tools/libs/work-files.js';
import { validateErrata } from '../../tools/errata.js';
import {
  getElementByTagName,
  getElementsByTagNames,
} from '../../tools/build-static/xml.js';
import { resolveAuthorId } from '../../tools/build-static/anthologies.js';

const loadJsonLines = (filename) =>
  readFileSync(filename, 'utf8')
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line));

const proseXml = (xml) =>
  xml.replace(/<poetry\b[^>]*>([\s\S]*?)<\/poetry>/gu, (_match, poetry) =>
    [...poetry.matchAll(
      /<(?:note|footnote)\b[^>]*>[\s\S]*?<\/(?:note|footnote)>/gu
    )]
      .map(([note]) => note)
      .join('\n')
  );

const proseWordDivisionPattern = /\b([\p{L}]{3,})- ([\p{L}]{3,})\b/gu;
const hyphenatedCoordinationWords = new Set([
  'and',
  'eller',
  'et',
  'och',
  'oder',
  'og',
  'or',
  'ou',
  'und',
]);

describe('tracked work corpus', () => {
  let filenames;
  const missingSorting = [];
  let translationNoteIssues;
  const originalSearchIssues = [];
  let bodyLinkIssues;
  let standaloneFootnoteIssues;
  let proseFootnoteIssues;
  let emptyAndreFiles;
  let editorialTitleIssues;
  let emptyWorkheadNoteIssues;
  let formattingIssues;
  let proseWordDivisionIssues;
  let pageBreakIssues;
  let pageIntervalIssues;
  let pageOnlySourceIssues;
  let facsimilePageSourceIssues;
  let poetryBoundaryBlankLineIssues;
  let nestedBodyBlockIssues;
  let sourceHrIssues;
  let sourceAuthorIssues;
  let anthologySourceIssues;
  let ornamentIssues;
  let andreWorkheadSourceIssues;
  let externalSourceLinkIssues;
  let linkedSourceIssues;
  let textFollowsNoteIssues;
  let textStructureIssues;
  let repeatedTitleIssues;
  let redundantTextTitleMetadataIssues;
  let singleLineSubtitleIssues;
  let shortTitleBlockIssues;
  let subtitleLinkIssues;
  let errataIssues;
  let unindexedAnthologyTexts;
  let wrappedSeparatorIssues;

  beforeAll(() => {
    const works = loadTrackedWorkFiles();
    const corpusWords = new Set(
      works.flatMap(({ content: xml }) =>
        [...xml.replace(/<[^>]+>/gu, ' ').matchAll(/[\p{L}]+/gu)].map(
          ([word]) => word.toLocaleLowerCase('da')
        )
      )
    );
    filenames = works.map((work) => work.filename);
    bodyLinkIssues = [];
    standaloneFootnoteIssues = [];
    proseFootnoteIssues = [];
    emptyAndreFiles = [];
    editorialTitleIssues = [];
    emptyWorkheadNoteIssues = [];
    formattingIssues = [];
    proseWordDivisionIssues = [];
    pageBreakIssues = [];
    pageIntervalIssues = [];
    pageOnlySourceIssues = [];
    facsimilePageSourceIssues = [];
    poetryBoundaryBlankLineIssues = [];
    nestedBodyBlockIssues = [];
    sourceHrIssues = [];
    sourceAuthorIssues = [];
    anthologySourceIssues = [];
    ornamentIssues = [];
    andreWorkheadSourceIssues = [];
    externalSourceLinkIssues = [];
    textFollowsNoteIssues = [];
    textStructureIssues = [];
    repeatedTitleIssues = [];
    redundantTextTitleMetadataIssues = [];
    singleLineSubtitleIssues = [];
    shortTitleBlockIssues = [];
    subtitleLinkIssues = [];
    errataIssues = [];
    unindexedAnthologyTexts = [];
    wrappedSeparatorIssues = [];

    const textAuthors = new Map();
    const textSources = new Map();
    const referenceDocuments = [];
    const authorCache = new Map();
    const authorForText = id => {
      const poetId = textAuthors.get(id);
      if (poetId == null) return null;
      if (authorCache.has(poetId) === false) {
        const info = parseWorkXml(readFileSync(`fdirs/${poetId}/info.xml`, 'utf8'));
        const name = getElementByTagName(info.documentElement, 'name');
        const part = tag => getElementByTagName(name, tag)?.textContent.trim() ?? '';
        const firstname = part('firstname');
        const lastname = part('lastname');
        const names = [
          [firstname, lastname].filter(value => value.length > 0).join(' '),
          lastname, lastname.split(/\s+/u).at(-1) ?? '',
          ...getElementsByTagNames(name, ['fullname', 'realname', 'pseudonym', 'christened', 'alternative'])
            .map(element => element.textContent.trim()),
        ];
        // Single given names also serve as established author names (e.g. Dante).
        if (firstname.toLocaleLowerCase('da') === poetId) names.push(firstname);
        authorCache.set(poetId, {
          id: poetId, names,
          noteName: name.getAttribute('note-form') === 'lastname' ? lastname : names[0],
          lang: info.documentElement.getAttribute('lang'),
          anonymous: info.documentElement.getAttribute('type') === 'collection',
        });
      }
      return authorCache.get(poetId);
    };
    works.forEach(({ content: xml, filename }) => {
      if (xml.includes('<nonum><center>---</center></nonum>')) {
        xml.split('\n').forEach((line, index) => {
          if (line.includes('<nonum><center>---</center></nonum>')) {
            wrappedSeparatorIssues.push(
              `${filename}:${index + 1}: Ulovligt <nonum><center>---</center></nonum>; brug --- på en selvstændig linje.`
            );
          }
        });
      }

      const workDocument = parseWorkXml(xml);
      editorialTitleIssues.push(...collectLinkTargetIssues(filename, workDocument));
      const sourceUrlFor = sourceUrlLookup(workDocument.documentElement);
      const anthologyDirectory = filename.match(/^fdirs\/(antologier[^/]+)\//);
      if (anthologyDirectory != null) {
        const anthologyId = anthologyDirectory[1];
        getElementsByTagNames(workDocument, ['text']).forEach((text) => {
          if (
            resolveAuthorId(text, anthologyId) === anthologyId &&
            text.getAttribute('skip-index') !== 'true'
          ) {
            unindexedAnthologyTexts.push(
              `${filename}: ${text.getAttribute('id')}`
            );
          }
        });
      }

      if (filename.endsWith('/andre.xml')) {
        const workBody = getElementByTagName(workDocument, 'workbody');
        const contents = getElementsByTagNames(workBody, [
          'text',
          'prose',
          'subwork',
        ]);

        if (contents.length === 0) {
          emptyAndreFiles.push(filename);
        }
      }

      if (
        xml !== formatWorkXml(xml) ||
        structuralTagsOutsideColumnZero(xml).length > 0
      ) {
        formattingIssues.push(filename);
      }

      for (const workhead of getElementsByTagNames(workDocument, ['workhead'])) {
        for (const note of getElementsByTagNames(workhead, ['note'])) {
          // References and images can render content without literal XML text.
          const renderedElements = getElementsByTagNames(note, ['xref', 'picture', 'img', 'asterism']);
          if (note.textContent.trim().length === 0 && renderedElements.length === 0) {
            emptyWorkheadNoteIssues.push(`${filename}: Tom <note> i <workhead>.`);
          }
        }
      }
      // A poem link can point to an entire section, e.g. Aladdin.
      for (const section of getElementsByTagNames(workDocument, ['section'])) {
        if (section.hasAttribute('id')) {
          textAuthors.set(section.getAttribute('id'), resolveAuthorId(section, filename.split('/')[1]));
        }
      }
      for (const text of getElementsByTagNames(workDocument, ['text', 'prose'])) {
        if (text.tagName === 'text') {
          const titleIssue = repeatedTitleIssue(text);
          if (titleIssue != null) repeatedTitleIssues.push(`${filename}#${text.getAttribute('id')}: ${titleIssue}`);
          const issue = originalSearchIssue(text);
          if (issue != null) originalSearchIssues.push(`${filename}#${text.getAttribute('id')}: ${issue}`);
        }
        if (text.hasAttribute('id') === false) continue;
        const id = text.getAttribute('id');
        const url = sourceUrlFor(text);
        if (url != null) textSources.set(id, url);
        textAuthors.set(id, resolveAuthorId(text, filename.split('/')[1]));
        const author = authorForText(id);
        const lang = text.hasAttribute('lang') ? text.getAttribute('lang') : author.lang;
        if (hasSortingForLang(lang) === false) {
          missingSorting.push(`${filename}#${id}: ${lang}`);
        }
      }
      const referenceDocument = parseWorkXml('<kalliopework/>');
      for (const note of getElementsByTagNames(workDocument, ['note', 'footnote'])) {
        editorialTitleIssues.push(...collectEditorialTitleIssues(filename, note));
        if (!note.hasAttribute('unknown-original-by') &&
            !getElementsByTagNames(note, ['a', 'xref']).some(link => link.hasAttribute('poem'))) continue;
        let owner = note.parentNode;
        while (owner != null && owner.hasAttribute?.('id') !== true) owner = owner.parentNode;
        const entry = referenceDocument.createElement('text');
        entry.setAttribute('id', owner?.getAttribute('id') ?? 'work');
        entry.setAttribute('author', resolveAuthorId(note.parentNode, filename.split('/')[1]));
        entry.appendChild(referenceDocument.importNode(note, true));
        referenceDocument.documentElement.appendChild(entry);
      }
      if (referenceDocument.documentElement.childNodes.length > 0) {
        referenceDocuments.push({ filename, document: referenceDocument });
      }
      for (const footnote of getElementsByTagNames(workDocument, ['footnote'])) {
        if (getElementsByTagNames(footnote, ['prose']).length > 0) {
          proseFootnoteIssues.push(`${filename}: <prose> inside <footnote>`);
        }
      }
      if (checksForWorkXml(xml).facsimiles === true) {
        facsimilePageSourceIssues.push(
          ...collectFacsimilePageSourceIssues(filename, workDocument),
        );
      }
      singleLineSubtitleIssues.push(
        ...collectSingleLineSubtitleIssues(filename, workDocument),
      );
      shortTitleBlockIssues.push(
        ...collectShortTitleBlockIssues(filename, workDocument),
      );
      subtitleLinkIssues.push(...collectSubtitleLinkIssues(filename, workDocument));
      sourceAuthorIssues.push(...collectSourceAuthorIssues(filename, workDocument));
      anthologySourceIssues.push(...collectAnthologySourceIssues(filename, workDocument));
      if (/<hr\b/u.test(xml)) {
        sourceHrIssues.push(filename);
      }
      for (const body of getElementsByTagNames(workDocument, ['body'])) {
        for (const block of getElementsByTagNames(body, [
          'poetry',
          'prose',
          'epigraph',
        ])) {
          const notePoetry = block.tagName === 'poetry' &&
            ['note', 'footnote'].includes(block.parentNode?.tagName);
          if (block.parentNode?.tagName !== 'body' && notePoetry === false) {
            nestedBodyBlockIssues.push(
              `${filename}: <${block.tagName}> inside <${block.parentNode?.tagName}>`
            );
          }
        }
        for (const note of getElementsByTagNames(body, ['note', 'footnote'])) {
          if (getElementsByTagNames(note, ['column', 'two-columns']).length > 0) {
            nestedBodyBlockIssues.push(`${filename}: column layout inside <${note.tagName}>`);
          }
        }
      }

      // Ornament spacing is checked separately, including at block boundaries.
      const xmlWithoutOrnamentBoundarySpacing = xml
        .replace(/(<poetry\b[^>]*>\r?\n)[ \t]*\r?\n(?=(?:<pb\b[^>]*\/>)?<asterism\b)/gu, '$1')
        .replace(/(<asterism\b[^>]*\/>\r?\n)[ \t]*\r?\n(?=<\/poetry>)/gu, '$1')
        .replace(
          /(<poetry(?:[ \t][^<>]*)?>\r?\n)[ \t]*\r?\n(?=<nonum><center>\*(?: \*){2,}<\/center><\/nonum>)/gu,
          '$1'
        )
        .replace(
          /(<nonum><center>\*(?: \*){2,}<\/center><\/nonum>\r?\n)[ \t]*\r?\n(?=<\/poetry>)/gu,
          '$1'
        );
      if (
        /<poetry(?:[ \t][^<>]*)?>\r?\n[ \t]*\r?\n/.test(
          xmlWithoutOrnamentBoundarySpacing
        ) ||
        /\r?\n[ \t]*\r?\n<\/poetry>/.test(xmlWithoutOrnamentBoundarySpacing)
      ) {
        poetryBoundaryBlankLineIssues.push(filename);
      }

      const checkFootnotes = /<(?:note|footnote)\b/.test(xml);
      for (const match of proseXml(xml).matchAll(proseWordDivisionPattern)) {
        const secondPart = match[2].toLocaleLowerCase('da');
        const joinedWord = `${match[1]}${match[2]}`.toLocaleLowerCase('da');
        if (
          corpusWords.has(joinedWord) &&
          !hyphenatedCoordinationWords.has(secondPart)
        ) {
          proseWordDivisionIssues.push(`${filename}: ${match[0]}`);
        }
      }

      ornamentIssues.push(...asterismIssues(xml, filename));

      const checks = checksForWorkXml(xml);
      if (/<(?:errata\b|footnote\b[^>]*\btype="errata")|<!--\s*Rettelsesark\b/iu.test(xml)) {
        errataIssues.push(...validateErrata(workDocument.documentElement, filename));
      }
      redundantTextTitleMetadataIssues.push(
        ...collectRedundantTextTitleMetadataIssues(filename, workDocument),
      );
      if (
        checkFootnotes !== true &&
        checks.bodyLinks !== true &&
        checks.sources !== true &&
        checks.sourcePolicy !== true &&
        checks.pageBreaks !== true &&
        checks.textStructure !== true
      ) {
        return;
      }

      if (checkFootnotes === true) {
        standaloneFootnoteIssues.push(
          ...collectStandaloneFootnoteIssues(filename, workDocument)
        );
      }
      const sourcePolicyIssues = collectSourcePolicyIssues(filename, workDocument);
      andreWorkheadSourceIssues.push(
        ...sourcePolicyIssues.andreWorkheadSources
      );
      externalSourceLinkIssues.push(...sourcePolicyIssues.externalSourceLinks);
      textFollowsNoteIssues.push(...sourcePolicyIssues.textFollowsNotes);
      if (checks.bodyLinks === true) {
        bodyLinkIssues.push(...collectBodyLinkIssues(filename, workDocument));
      }
      if (checks.textStructure === true) {
        textStructureIssues.push(
          ...collectTextStructureIssues(filename, workDocument)
        );
      }
      if (checks.sources === true) {
        const sourceIssues = collectSourceStructureIssues(filename, workDocument);
        pageIntervalIssues.push(...sourceIssues.pageIntervals);
        pageOnlySourceIssues.push(...sourceIssues.pageOnlySources);
      }
      if (checks.pageBreaks === true) {
        pageBreakIssues.push(
          ...collectPageBreakIssues(filename, xml, workDocument)
        );
      }
    });
    linkedSourceIssues = referenceDocuments.flatMap(({ filename, document }) =>
      collectLinkedSourceIssues(filename, document, textSources),
    );
    translationNoteIssues = referenceDocuments.flatMap(({ filename, document }) =>
      collectTranslationNoteIssues(filename, document, authorForText),
    );
  });

  it('requires valid dates and mutually exclusive original text statuses', () => {
    expect(originalSearchIssues).toEqual([]);
  });

  it('requires named target poets in editorial notes and footnotes and explained translation references', () => {
    expect(translationNoteIssues).toEqual([]);
  });

  it('has a sorting rule for every text language', () => {
    expect(missingSorting).toEqual([]);
  });

  it('contains tracked work files', () => {
    expect(filenames.length).toBeGreaterThan(0);
  });

  it('checks linked titles in editorial notes and footnotes', () => {
    expect(editorialTitleIssues).toEqual([]);
  });

  it('does not contain empty notes in workhead', () => {
    expect(emptyWorkheadNoteIssues).toEqual([]);
  });

  it('does not contain empty andre.xml files', () => {
    expect(emptyAndreFiles).toEqual([]);
  });

  it('keeps every work canonically formatted', () => {
    expect(formattingIssues).toEqual([]);
  });

  it('forbids <nonum><center>---</center></nonum>; use --- on its own line', () => {
    expect(wrappedSeparatorIssues).toEqual([]);
  });

  it('keeps poetry free of leading and trailing blank lines', () => {
    expect(poetryBoundaryBlankLineIssues).toEqual([]);
  });

  it('keeps body blocks separate and permits poetry, but not column layout, in notes', () => {
    expect(nestedBodyBlockIssues).toEqual([]);
  });

  it('uses source separator lines instead of hr elements', () => {
    expect(sourceHrIssues).toEqual([]);
  });

  it('does not preserve probable print-line word divisions in prose', () => {
    expect(proseWordDivisionIssues).toEqual([]);
  });

  it('requires canonical asterisms with one blank line on each side', () => {
    expect(ornamentIssues).toEqual([]);
  });

  it('keeps anthology texts without an identified author out of indexes', () => {
    expect(unindexedAnthologyTexts).toEqual([]);
  });

  it('attaches poetry footnotes to text or headings', () => {
    expect(standaloneFootnoteIssues).toEqual([]);
  });

  it('keeps prose wrappers out of all footnotes, including title and subtitle footnotes', () => {
    expect(proseFootnoteIssues).toEqual([]);
  });

  it('keeps links out of work body text', () => {
    expect(bodyLinkIssues).toEqual([]);
  });

  it('matches bibliographic authors or translators to the work author', () => {
    expect(sourceAuthorIssues).toEqual([]);
  });

  it('requires structured sources with editors for anthology works', () => {
    expect(anthologySourceIssues).toEqual([]);
  });

  it('requires a workhead source for every page-only text source', () => {
    expect(pageOnlySourceIssues).toEqual([]);
  });

  it('requires legal page intervals on text sources', () => {
    expect(pageIntervalIssues).toEqual([]);
  });

  it('requires legal text page references for work sources with a facsimile and page count', () => {
    expect(facsimilePageSourceIssues).toEqual([]);
  });

  it('places sources on individual texts in andre.xml', () => {
    expect(andreWorkheadSourceIssues).toEqual([]);
  });

  it('keeps the digital source of a linked text out of the same note or footnote', () => {
    expect(linkedSourceIssues).toEqual([]);
  });

  it('uses source icons for external references and keeps literary text links internal', () => {
    expect(externalSourceLinkIssues).toEqual([]);
  });

  it('does not describe structured sources with "Teksten følger" notes', () => {
    expect(textFollowsNoteIssues).toEqual([]);
  });

  it('does not assign first lines to titled prose-only texts', () => {
    expect(textStructureIssues).toEqual([]);
  });

  it('does not repeat an explicit title on the opening line', () => {
    expect(repeatedTitleIssues).toEqual([]);
  });

  it('does not retain text title metadata identical to the title', () => {
    expect(redundantTextTitleMetadataIssues).toEqual([]);
  });

  it('requires at least three lines across all parts of a title block', () => {
    expect(shortTitleBlockIssues).toEqual([]);
  });

  it('does not wrap a single subtitle line in a line element', () => {
    expect(singleLineSubtitleIssues).toEqual([]);
  });

  it('keeps links out of subtitles throughout the work corpus', () => {
    expect(subtitleLinkIssues).toEqual([]);
  });

  it('keeps declared page-break markup consistent', () => {
    expect(pageBreakIssues).toEqual([]);
  });

  it('requires applied errata and well-formed correction comments', () => {
    expect(errataIssues).toEqual([]);
  });

  it('conforms to the Kalliope work schema', () => {
    try {
      execFileSync(
        'xmllint',
        ['--noout', '--relaxng', 'schemas/kalliopework.rng', ...filenames],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }
      );
    } catch (error) {
      throw new Error(error.stderr || error.message);
    }
  });
});

describe('registered first-edition placeholders', () => {
  const decisions = JSON.parse(
    readFileSync(
      'tools/data/indsamling/register/manual-decisions.json',
      'utf8'
    )
  ).decisions.filter(
    ({ decision, entity }) =>
      decision === 'register-first-edition' && entity === 'work'
  );
  const registeredWorks = new Map(
    loadJsonLines('tools/data/indsamling/register/vaerker.jsonl').map((work) => [
      work.id,
      work,
    ])
  );

  it('keeps every selected publication as an indexed work file', () => {
    const issues = [];

    decisions.forEach(({ id, kalliope }) => {
      const poetId = kalliope?.poet_id;
      const workId = kalliope?.work_id;
      const filename = `fdirs/${poetId}/${workId}.xml`;
      const work = registeredWorks.get(id);

      if (work?.kalliope?.poet_id !== poetId || work?.kalliope?.work_id !== workId) {
        issues.push(`${id}: missing or inconsistent work-register link`);
      }
      if (work?.status === 'included') {
        return;
      }
      if (work?.status !== 'registered') {
        issues.push(`${id}: missing or inconsistent work-register status`);
      }
      if (!poetId || !workId || workId === 'andre' || !existsSync(filename)) {
        issues.push(`${id}: invalid or missing placeholder path ${filename}`);
        return;
      }

      const xml = readFileSync(filename, 'utf8');
      const document = parseWorkXml(xml);
      const root = document.documentElement;
      const workhead = getElementByTagName(root, 'workhead');
      const title = getElementByTagName(workhead, 'title');
      const year = getElementByTagName(workhead, 'year');
      const contents = getElementsByTagNames(root, [
        'workbody',
        'text',
        'prose',
        'subwork',
      ]);

      const isCompletedWork =
        root.getAttribute('status') === 'complete' && contents.length > 0;
      if (
        root.getAttribute('id') !== workId ||
        root.getAttribute('author') !== poetId ||
        (root.getAttribute('status') !== 'incomplete' && !isCompletedWork) ||
        root.getAttribute('type') !== 'poetry' ||
        !title?.textContent.trim() ||
        !year?.textContent.trim() ||
        (!isCompletedWork && contents.length !== 0)
      ) {
        issues.push(`${id}: invalid placeholder metadata or body`);
      }

      const { workids } = discoverPoetFiles([poetId]);
      if (workids.get(poetId).includes(workId) === false) {
        issues.push(`${id}: ${workId} is not automatically registered`);
      }
    });

    expect(issues).toEqual([]);
  });
});
