import { embeddedTextIssues } from './build-static/embedded-text.js';
import { DOMParser } from '@xmldom/xmldom';
import {
  pageIntervalError,
  pageOnlySourceError,
  parsePageInterval,
} from './build-static/source-validation.js';
import { getElementsByTagNames, safeGetInnerXML } from './build-static/xml.js';
import { parseSourceBibliography } from './build-static/source.js';

const directChildren = (element, name) =>
  Array.from(element.childNodes).filter(
    child => child.nodeType === 1 && child.nodeName === name,
  );

const directChild = (node, name) =>
  directChildren(node, name)[0] ?? null;

const hasAncestor = (node, name) => {
  let current = node.parentNode;
  while (current != null) {
    if (current.nodeName === name) {
      return true;
    }
    current = current.parentNode;
  }
  return false;
};

// Notes can be printed as endnotes, later than the verse containing their marker.
const noteAncestor = node => {
  let current = node.parentNode;
  while (current != null) {
    if (current.nodeName === 'note' || current.nodeName === 'footnote') {
      return current;
    }
    current = current.parentNode;
  }
  return null;
};

// A score may print several lyric stanzas in parallel across the same spread.
const poetryStreamAncestor = node => {
  let current = node.parentNode;
  while (current != null) {
    if (current.nodeName === 'poetry' && current.hasAttribute('facs') === true) return current;
    current = current.parentNode;
  }
  return null;
};

const ignoresTest = (node, testName) =>
  (node.getAttribute('ignore-tests') ?? '')
    .split(',')
    .map(value => value.trim())
    .includes(testName);

const parseArabicPageNumber = value => {
  if (!/^\d+$/.test(value)) {
    return null;
  }
  return parseInt(value, 10);
};

const expectedPageBreakCount = pages => {
  const interval = parsePageInterval(pages);
  return interval == null ? null : interval.to - interval.from;
};

const parseFacsimilePageNumber = value => {
  const match = /^(\d+)\.jpg$/i.exec(value);
  return match == null ? null : parseInt(match[1], 10);
};

const parsePhysicalPageInterval = value => {
  const interval = parsePageInterval(value);
  return interval != null && interval.from > 0 &&
    Number.isSafeInteger(interval.from) === true &&
    Number.isSafeInteger(interval.to) === true &&
    /^\d+(?:\s*[-–]\s*\d+)?$/.test(value ?? '') === true
    ? interval : null;
};

const standalonePageBreaks = xml => {
  const pattern = /<pb\b[^>]*\/>[ \t]*(?=\r?\n|$)/g;
  return Array.from(xml.matchAll(pattern)).map(match => ({
    line: xml.slice(0, match.index).split(/\r?\n/).length,
    markup: match[0].trim(),
  }));
};

const indentedPageBreaks = xml => {
  const pattern = /^[ \t]+(<pb\b[^>]*\/>)/gm;
  return Array.from(xml.matchAll(pattern)).map(match => ({
    line: xml.slice(0, match.index).split(/\r?\n/).length,
    markup: match[1],
  }));
};

const textEntries = document => {
  const texts = Array.from(document.getElementsByTagName('text'));
  const proseTexts = Array.from(document.getElementsByTagName('prose')).filter(
    prose =>
      directChild(prose, 'head') != null && directChild(prose, 'body') != null,
  );
  return [...texts, ...proseTexts];
};

const textEntryAncestor = node => {
  let current = node.parentNode;
  while (current != null) {
    if (
      current.nodeName === 'text' ||
      (current.nodeName === 'prose' &&
        directChild(current, 'head') != null &&
        directChild(current, 'body') != null)
    ) {
      return current;
    }
    current = current.parentNode;
  }
  return null;
};

const facsimileSourceId = pageBreak => {
  const textEntry = textEntryAncestor(pageBreak);
  const head = textEntry == null ? null : directChild(textEntry, 'head');
  const source = head == null ? null : directChild(head, 'source');
  return source?.getAttribute('facsimile') ?? source?.getAttribute('in') ?? '';
};

const parseWorkXml = xml =>
  new DOMParser().parseFromString(xml, 'text/xml');

const checksForWorkXml = xml => ({
  bodyLinks: /<(?:a|xref)\b/.test(xml),
  facsimiles: /<source\b[^>]*\bfacsimile\s*=/.test(xml),
  pageBreaks: /<(?:pagebreaks|pb)\b/.test(xml),
  sourcePolicy: /<(?:note|source)\b/.test(xml),
  sources: /<source\b[^>]*\bpages\s*=/.test(xml),
  textStructure: /<(?:text|missing-text)\b/.test(xml),
});

export const collectLinkTargetIssues = (filename, doc) => {
  const issues = [];
  for (const element of Array.from(doc.getElementsByTagName('*'))) {
    const report = message => issues.push(`${filename}:${element.lineNumber}: ${message}`);
    for (const name of ['id', 'poem']) {
      const id = element.getAttribute(name);
      if (id != null && /[,?#\s]/u.test(id)) report(`Uren ${name}="${id}". Angiv sider og vers separat.`);
    }
    const verses = element.getAttribute('verses');
    const target = element.getAttribute('target-verses');
    if (verses == null && target == null) continue;
    if (element.hasAttribute('poem') === false || ['a', 'xref'].includes(element.tagName) === false) {
      report('Vershenvisninger kræver et digtlink.');
    }
    for (const range of [verses, target]) {
      if (range == null) continue;
      const match = /^([1-9]\d*)(?:-([1-9]\d*)|ff)?$/u.exec(range);
      if (match == null || Number(match[2]) < Number(match[1])) report(`Ugyldigt versinterval ${range}.`);
    }
    if (verses === target) report('Udelad target-verses, når det svarer til verses.');
    if (verses != null) {
      let note = element.parentNode;
      while (note != null && ['note', 'footnote'].includes(note.nodeName) === false) note = note.parentNode;
      if (note?.getAttribute('editorial') !== 'true') report('Brug kun target-verses uden for Kalliope-noter.');
      if (/^\s*,\s*(vers|linje|v\.)\s+\d/iu.test(element.nextSibling?.nodeValue ?? '')) {
        report('Dobbelt versangivelse efter digtlink.');
      }
    }
  }
  return issues;
};

const hasXrefReason = link => {
  let previous = link.previousSibling;
  while (previous?.nodeType === 3 && previous.textContent.trim() === '') {
    previous = previous.previousSibling;
  }
  return previous?.nodeType === 8 && /^\s*xref:\s*\S/u.test(previous.data);
};

export const collectEditorialTitleIssues = (filename, note) => {
  if (note.getAttribute('editorial') !== 'true') return [];
  const issues = [];
  for (const link of getElementsByTagNames(note, ['a', 'xref'])) {
    const location = `${filename}:${link.lineNumber}`;
    const href = link.getAttribute('href') ?? '';
    // A named fragment can refer to a passage inside a work.
    if (/^(?:https?:\/\/(?:www\.)?kalliope\.org)?\/[a-z]{2}\/(?:text|poem|work)\/[^#]+$/u.test(href)) {
      issues.push(`${location}: Brug <xref poem="…"/> eller <a work="…"> til ${href}.`);
    }
    if (link.hasAttribute('poem')) {
      const target = link.getAttribute('poem');
      if (hasAncestor(link, 'i') || link.getElementsByTagName('i').length > 0) {
        issues.push(`${location}: Digttitlen ${target} må ikke stå i kursiv.`);
      }
      if (/»\s*$/u.test(link.previousSibling?.nodeValue ?? '') &&
          /^\s*«/u.test(link.nextSibling?.nodeValue ?? '')) {
        issues.push(`${location}: Fjern ekstra anførselstegn omkring digtlinket ${target}.`);
      }
      if (link.tagName === 'a') {
        if (hasXrefReason(link) === false) {
          issues.push(`${location}: Brug <xref poem="${target}"/> eller begrund undtagelsen i <!-- xref: ... -->.`);
        }
        if (/^»[^»«]*[^»«\s][^»«]*«$/u.test(link.textContent.trim()) === false) {
          issues.push(`${location}: Sæt titlen på ${target} i »…« og versnumre uden for linket.`);
        }
      }
    }
    if (link.hasAttribute('work') && hasAncestor(link, 'i') === false) {
      const title = link.getElementsByTagName('i')[0];
      if (title == null || title.textContent.trim() === '') {
        issues.push(`${location}: Sæt værktitlen på ${link.getAttribute('work')} i <i>.`);
      }
    }
  }
  return issues;
};

const collectBodyLinkIssues = (filename, document) => {
  const issues = [];

  ['a', 'xref'].forEach(tagName => {
    Array.from(document.getElementsByTagName(tagName)).forEach(link => {
      if (
        (hasAncestor(link, 'body') !== true && hasAncestor(link, 'front') !== true) ||
        hasAncestor(link, 'note') === true ||
        hasAncestor(link, 'footnote') === true
      ) {
        return;
      }

      const text = textEntryAncestor(link);
      const textId = text?.getAttribute('id') ?? '(ukendt tekst)';
      issues.push(
        `${filename}: text ${textId} has <${tagName}> directly in <body>; move the link to <note> or <footnote>.`,
      );
    });
  });

  return issues;
};

const collectStandaloneFootnoteIssues = (filename, document) => {
  const issues = [];
  Array.from(document.getElementsByTagName('poetry')).forEach(poetry => {
    const notes = [];
    const visibleContent = node => {
      if (node.nodeType === 3) return node.nodeValue ?? '';
      if (node.nodeType !== 1) return '';
      if (node.nodeName === 'footnote' || node.nodeName === 'note') {
        notes.push(node);
        return `\uE000${notes.length - 1}\uE001`;
      }
      if (['pb', 'num', 'margin', 'resetnum'].includes(node.nodeName)) {
        return '';
      }
      if (node.nodeName === 'br') return '\n';
      return Array.from(node.childNodes).map(visibleContent).join('');
    };
    const textId = textEntryAncestor(poetry)?.getAttribute('id') ?? '(ukendt tekst)';
    visibleContent(poetry).split(/\r?\n/).forEach(line => {
      const markers = Array.from(line.matchAll(/\uE000(\d+)\uE001/g));
      if (
        markers.length === 0 ||
        line.replace(/\uE000\d+\uE001/g, '').trim().length > 0
      ) {
        return;
      }
      markers.forEach(marker => {
        const note = notes[Number(marker[1])];
        const preview = note.textContent.replace(/\s+/g, ' ').trim().slice(0, 80);
        issues.push(
          `${filename}: text ${textId} has a standalone <${note.nodeName}> (${preview}); attach it to its text or heading.`,
        );
      });
    });
  });
  return issues;
};

const collectTextStructureIssues = (filename, document) => {
  const issues = Array.from(document.getElementsByTagName('text')).flatMap(text => embeddedTextIssues(text, filename));
  for (const item of Array.from(document.getElementsByTagName('missing-text'))) {
    if (document.documentElement.getAttribute('status') !== 'incomplete') {
      issues.push(filename + ' kræver status="incomplete" ved missing-text');
    }
    let container = item.parentNode;
    while (container?.nodeName === 'content' && container.parentNode?.nodeName === 'section') {
      container = container.parentNode.parentNode;
    }
    if (container?.nodeName !== 'workbody' || container.parentNode !== document.documentElement) {
      issues.push(filename + ' har missing-text uden for indholdsfortegnelsen');
    }
  }

  Array.from(document.getElementsByTagName('text')).forEach(text => {
    const head = directChild(text, 'head');
    const body = directChild(text, 'body');
    if (
      head == null ||
      body == null ||
      directChild(head, 'firstline') == null ||
      directChild(head, 'title') == null
    ) {
      return;
    }

    const bodyElements = Array.from(body.childNodes).filter(
      child => child.nodeType === 1,
    );
    if (
      bodyElements.length > 0 &&
      bodyElements.every(element => element.nodeName === 'prose')
    ) {
      const textId = text.getAttribute('id') ?? '(missing id)';
      issues.push(
        `${filename}: text ${textId} has a title and only <prose> in <body> and must not have <firstline> in <head>.`,
      );
    }
  });

  return issues;
};

const titleLine = value => value.trim().replace(/\s+/gu, ' ').toLocaleLowerCase('da-DK');

const repeatedTitleIssue = text => {
  const head = directChild(text, 'head');
  const body = directChild(text, 'body');
  if (!head || !body || ignoresTest(text, 'repeated-title')) return null;
  const title = directChild(head, 'title');
  if (!title) return null;

  const block = Array.from(body.childNodes).find(node => node.nodeType === 1);
  if (!block || !['poetry', 'prose'].includes(block.nodeName)) return null;
  const opening = block.textContent.trimStart().split('\n', 1)[0];
  const name = titleLine(title.textContent);
  if (!name || titleLine(opening) !== name) return null;

  // A recorded verse may also serve as the title. Its index form can
  // omit punctuation or join short lines from the printed page.
  const firstline = directChild(head, 'firstline');
  if (firstline) {
    const words = value => titleLine(value).replace(/[\p{P}\s]+/gu, ' ').trim();
    const verse = words(firstline.textContent);
    const heading = words(name);
    if (heading && verse === heading) return null;
    if (heading && verse.startsWith(heading + ' ') &&
        words(block.textContent).startsWith(verse)) return null;
  }
  return `repeats <title> on the first line of <${block.nodeName}>: ${opening.trim()}`;
};

const collectRedundantTextTitleMetadataIssues = (filename, document) => {
  const issues = [];

  Array.from(document.getElementsByTagName('text')).forEach(text => {
    const head = directChild(text, 'head');
    const title = head == null ? null : directChild(head, 'title');
    if (title == null) {
      return;
    }

    const titleContent = safeGetInnerXML(title);
    ['toctitle', 'indextitle', 'linktitle'].forEach(field => {
      const fieldElement = directChild(head, field);
      if (
        fieldElement != null &&
        safeGetInnerXML(fieldElement) === titleContent
      ) {
        const textId = text.getAttribute('id') ?? '(missing id)';
        issues.push(
          `${filename}: text ${textId} has a redundant <${field}> identical to <title>.`,
        );
      }
    });
  });

  return issues;
};

const collectSubtitleLinkIssues = (filename, document) => {
  const issues = [];
  for (const subtitle of Array.from(document.getElementsByTagName('subtitle'))) {
    for (const link of getElementsByTagNames(subtitle, ['a', 'xref'])) {
      const ownerId = subtitle.parentNode?.parentNode?.getAttribute('id') ?? '(missing id)';
      issues.push(`${filename}: ${ownerId} has <${link.nodeName}> in <subtitle>; move the link to a note outside the subtitle.`);
    }
  }
  return issues;
};

const collectShortTitleBlockIssues = (filename, document) => {
  const issues = [];
  for (const block of Array.from(document.getElementsByTagName('titleblock'))) {
    const parts = directChildren(block, 'part');
    const lineCount = parts.reduce((count, part) =>
      count + directChildren(part, 'line').length + directChildren(part, 'p').length, 0);
    if (lineCount < 3) {
      const head = block.parentNode;
      const ownerId = head.parentNode.getAttribute('id') ?? '(missing id)';
      issues.push(
        `${filename}: ${head.nodeName} ${ownerId} has a <titleblock> with fewer than three lines. Use ordinary title fields.`,
      );
    }
  }
  return issues;
};

const collectSingleLineSubtitleIssues = (filename, document) => {
  const issues = [];

  Array.from(document.getElementsByTagName('subtitle')).forEach(subtitle => {
    const head = subtitle.parentNode;
    if (head.nodeName !== 'head' && head.nodeName !== 'workhead') {
      return;
    }
    if (directChildren(subtitle, 'line').length === 1) {
      const ownerId = head.parentNode.getAttribute('id') ?? '(missing id)';
      issues.push(
        `${filename}: ${head.nodeName} ${ownerId} has a <subtitle> with only one <line>; remove the <line> wrapper.`,
      );
    }
  });

  return issues;
};

const collectAnthologySourceIssues = (filename, document) => {
  const work = document.documentElement;
  if (work.getAttribute('type') !== 'anthology') {
    return [];
  }
  const workhead = directChild(work, 'workhead');
  const workSources = workhead == null ? [] : directChildren(workhead, 'source');
  const issues = [];
  if (workSources.length === 0) {
    issues.push(`${filename}: anthology requires a structured workhead source with an editor.`);
  }
  const sources = workSources.map(source => ({
    source,
    context: `work source "${source.getAttribute('id') ?? 'default'}"`,
  }));
  for (const text of textEntries(document)) {
    const head = directChild(text, 'head');
    if (head == null) {
      continue;
    }
    for (const source of directChildren(head, 'source')) {
      // Empty text sources inherit the selected work source's bibliography.
      if (safeGetInnerXML(source).trim().length === 0) {
        continue;
      }
      sources.push({
        source,
        context: `text ${text.getAttribute('id')} source`,
      });
    }
  }
  for (const { source, context } of sources) {
    try {
      const bibliography = parseSourceBibliography(source);
      if (bibliography == null) {
        issues.push(`${filename}: ${context} requires a structured bibliography with an editor.`);
      } else if ((bibliography.editors ?? []).length === 0) {
        issues.push(`${filename}: ${context} requires an editor.`);
      }
    } catch (error) {
      issues.push(`${filename}: ${context}: ${error.message}`);
    }
  }
  return issues;
};

const collectSourceAuthorIssues = (filename, document) => {
  const work = document.documentElement;
  const workAuthor = work.getAttribute('author');
  if (
    workAuthor == null || workAuthor === '' ||
    /^fdirs\/(?:antologier|tidsskrifter)[^/]+\//u.test(filename)
  ) {
    return [];
  }
  const workhead = directChild(work, 'workhead');
  if (workhead == null) {
    return [];
  }
  const issues = [];
  for (const source of directChildren(workhead, 'source')) {
    const personIds = [
      ...directChildren(source, 'author'),
      ...directChildren(source, 'translator'),
    ].map(person => person.getAttribute('id'))
      .filter(id => id != null && id !== '');
    if (personIds.length > 0 && !personIds.includes(workAuthor)) {
      const sourceId = source.getAttribute('id') ?? 'default';
      issues.push(
        `${filename}: source "${sourceId}" has author/translator ids [${personIds.join(', ')}] that do not match kalliopework/@author="${workAuthor}".`,
      );
    }
  }
  return issues;
};

const collectSourceStructureIssues = (filename, document) => {
  const pageOnlySources = [];
  const pageIntervals = [];
  const work = document.documentElement;
  const workhead = directChild(work, 'workhead');

  Array.from(work.getElementsByTagName('text')).forEach(text => {
    const head = directChild(text, 'head');
    if (head == null) {
      return;
    }

    directChildren(head, 'source').forEach(textSource => {
      const textId = text.getAttribute('id') ?? '(ukendt tekst)';
      const sourceError = pageOnlySourceError({
        filename,
        textId,
        textSource,
        workhead,
      });
      if (sourceError != null) {
        pageOnlySources.push(sourceError);
      }
    });
  });

  Array.from(work.getElementsByTagName('source')).forEach(textSource => {
    if (
      textSource.getAttribute('pages') == null ||
      textSource.parentNode?.nodeName !== 'head' ||
      textSource.parentNode?.parentNode?.nodeName === 'workhead'
    ) {
      return;
    }
    const text = textSource.parentNode.parentNode;
    const intervalError = pageIntervalError({
      filename,
      textId: text.getAttribute('id') ?? '(ukendt tekst)',
      textSource,
    });
    if (intervalError != null) {
      pageIntervals.push(intervalError);
    }
  });

  return { pageIntervals, pageOnlySources };
};

const collectFacsimilePageSourceIssues = (filename, document) => {
  const workhead = directChild(document.documentElement, 'workhead');
  if (workhead == null) {
    return [];
  }
  const sources = directChildren(workhead, 'source');

  return textEntries(document).flatMap(text => {
    const head = directChild(text, 'head');
    const source = head == null ? null : directChild(head, 'source');
    const sourceId = source?.getAttribute('in') ?? 'default';
    const workSource = sources.find(
      candidate => (candidate.getAttribute('id') ?? 'default') === sourceId,
    );
    if (
      (workSource?.getAttribute('facsimile') ?? '').trim() === '' ||
      (workSource?.getAttribute('facsimile-pages-num') ?? '').trim() === ''
    ) {
      return [];
    }

    const pages = source?.getAttribute('pages') ?? null;
    const facsimilePages = source?.getAttribute('facsimile-pages') ?? null;
    const textId = text.getAttribute('id') ?? '(ukendt tekst)';
    const label = `${filename}: text ${textId}`;
    if (pages == null && facsimilePages == null) {
      return [`${label} requires source pages or facsimile-pages for its work facsimile.`];
    }

    const issues = [];
    if (pages != null && parsePageInterval(pages) == null) {
      issues.push(`${label} has an invalid source pages interval: ${pages}.`);
    }
    if (facsimilePages != null) {
      const interval = parsePageInterval(facsimilePages);
      const pageCount = Number(workSource.getAttribute('facsimile-pages-num'));
      if (
        /^\d+(?:\s*[-–]\s*\d+)?$/.test(facsimilePages.trim()) !== true ||
        interval == null || interval.from < 1 || interval.to > pageCount
      ) {
        issues.push(`${label} has an invalid source facsimile-pages interval: ${facsimilePages}.`);
      }
    }
    return issues;
  });
};

const collectSourcePolicyIssues = (filename, document) => {
  const andreWorkheadSources = [];
  const externalSourceLinks = [];
  const textFollowsNotes = [];
  const work = document.documentElement;
  const workhead = directChild(work, 'workhead');

  if (filename.endsWith('/andre.xml') && workhead != null) {
    directChildren(workhead, 'source').forEach(() => {
      andreWorkheadSources.push(
        `${filename}: <source> must be placed in each text <head>, not in <workhead>, in andre.xml.`,
      );
    });
  }

  const isExternalWebLink = href =>
    /^(?:https?:)?\/\//iu.test(href) &&
    !/^(?:https?:)?\/\/(?:www\.)?kalliope\.org(?:\/|$)/iu.test(href);

  // These endpoints serve transcribed literary texts, rather than scan pages.
  const isExternalLiteraryText = href => {
    let url;
    try {
      url = new URL(href, 'https://kalliope.org');
    } catch {
      return false;
    }
    const host = url.hostname.toLowerCase();
    const pathname = url.pathname;
    if (host === 'wikisource.org' || host.endsWith('.wikisource.org')) {
      // Scan pages, scan indexes and the biographical dictionary are sources.
      return /^\/wiki\//iu.test(pathname) &&
        !/^\/wiki\/(?:ADB|Page|Index|File|Image|Livre|Seite|Datei|Side)(?::|%3a)/iu.test(pathname);
    }
    return (host === 'writersinspire.org' && pathname.startsWith('/content/')) ||
      host === 'shakespeare.mit.edu' || host === 'www.bartleby.com' || host === 'bartleby.com' ||
      (host.endsWith('.perseus.tufts.edu') && pathname.startsWith('/hopper/text')) ||
      (host === 'texts.alpheios.net' && pathname.startsWith('/text/'));
  };

  Array.from(work.getElementsByTagName('source')).forEach(source => {
    Array.from(source.getElementsByTagName('*')).filter(link => ['a', 'xref'].includes(link.nodeName)).forEach(link => {
      if (isExternalWebLink(link.getAttribute('href') ?? '')) {
        externalSourceLinks.push(
          `${filename}: use source/@href instead of <a href> inside <source>.`,
        );
      }
    });
  });

  // Editorial references use the source glyph, never an external linked title.
  // Source metadata is handled above; internal links and mail links remain legal.
  ['a', 'xref'].forEach(tagName => {
    Array.from(work.getElementsByTagName(tagName)).forEach(link => {
      const href = link.getAttribute('href') ?? '';
      if (noteAncestor(link) == null || !isExternalWebLink(href)) {
        return;
      }
      if (link.textContent.trim() !== '↬') {
        externalSourceLinks.push(
          `${filename}: external references in notes must use the source icon ↬; insert poems internally or cite a printed source.`,
        );
      }
      if (isExternalLiteraryText(href)) {
        externalSourceLinks.push(
          `${filename}: do not link directly to an external literary text (${href}); use an internal text or a printed bibliographic reference.`,
        );
      }
    });
  });

  Array.from(work.getElementsByTagName('note')).forEach(note => {
    const normalizedText = note.textContent
      .replace(/\s+/gu, ' ')
      .trim()
      .toLocaleLowerCase('da-DK');
    if (normalizedText.includes('teksten følger')) {
      textFollowsNotes.push(
        `${filename}: replace the note phrase "Teksten følger" with a structured <source>.`,
      );
    }
  });

  return { andreWorkheadSources, externalSourceLinks, textFollowsNotes };
};

const collectPageBreakIssues = (
  filename,
  xml,
  document = parseWorkXml(xml),
) => {
  const work = document.documentElement;
  const declarations = Array.from(document.getElementsByTagName('pagebreaks'));
  const issues = [];
  const countByFacsimile = declarations.some(declaration =>
    declaration.parentNode.nodeName === 'workhead' &&
    declaration.getAttribute('count-by') === 'facsimile');

  indentedPageBreaks(xml).forEach(({ line, markup }) => {
    issues.push(
      `${filename}:${line}: indentation before ${markup} belongs after the page break.`,
    );
  });

  declarations.forEach(declaration => {
    if (declaration.parentNode?.nodeName !== 'workhead') {
      issues.push(`${filename}: <pagebreaks/> must be a child of <workhead>.`);
    }
  });

  if (declarations.length > 1) {
    issues.push(
      `${filename}: <workhead> must not contain multiple <pagebreaks/> declarations.`,
    );
  }
  if (declarations.length === 0) {
    return issues;
  }

  standalonePageBreaks(xml).forEach(({ line, markup }) => {
    issues.push(
      `${filename}:${line}: ${markup} must prefix the first content on its source page on the same XML line.`,
    );
  });

  const pageBreaks = Array.from(document.getElementsByTagName('pb'));
  pageBreaks.forEach(pageBreak => {
    const facs = pageBreak.getAttribute('facs');
    if (facs == null || facs.trim() === '') {
      issues.push(`${filename}: every <pb> requires a non-empty facs attribute.`);
    } else if (!/^[^/\\]+\.jpg$/i.test(facs)) {
      issues.push(
        `${filename}: pb/@facs must be a JPEG filename without a path: ${facs}`,
      );
    } else if (parseFacsimilePageNumber(facs) == null) {
      issues.push(
        `${filename}: pb/@facs must use a numeric JPEG filename: ${facs}`,
      );
    }
    const inHeadingFootnote = (hasAncestor(pageBreak, 'text') === true ||
      hasAncestor(pageBreak, 'section') === true) &&
      hasAncestor(pageBreak, 'head') === true &&
      hasAncestor(pageBreak, 'footnote') === true;
    const inTextTitleBlock = hasAncestor(pageBreak, 'titleblock') &&
      hasAncestor(pageBreak, 'head') && hasAncestor(pageBreak, 'text');
    if (!hasAncestor(pageBreak, 'body') && !hasAncestor(pageBreak, 'front') &&
        !inHeadingFootnote && !inTextTitleBlock) {
      issues.push(`${filename}: <pb> must occur inside a text body.`);
    }
  });

  const orderByText = declarations.some(declaration => declaration.getAttribute('order') === 'text');
  const previousFacsimilePages = new Map();
  pageBreaks.forEach(pageBreak => {
    const facs = pageBreak.getAttribute('facs');
    const facsimilePage = facs == null ? null : parseFacsimilePageNumber(facs);
    const owner = orderByText === true ? textEntryAncestor(pageBreak) : null;
    const sourceId = (orderByText === true ? poetryStreamAncestor(pageBreak) ?? noteAncestor(pageBreak) : noteAncestor(pageBreak) ?? poetryStreamAncestor(pageBreak)) ?? (orderByText === true ? owner : facsimileSourceId(pageBreak));
    const previousFacsimilePage = previousFacsimilePages.get(sourceId) ?? null;
    if (
      facsimilePage != null &&
      previousFacsimilePage != null &&
      facsimilePage < previousFacsimilePage.number
    ) {
      issues.push(
        `${filename}: pb/@facs must not decrease within one source: ${previousFacsimilePage.label} before ${facs}.`,
      );
    }
    if (facsimilePage != null) {
      previousFacsimilePages.set(sourceId, {
        label: facs,
        number: facsimilePage,
      });
    }
  });

  textEntries(document).forEach(text => {
    const previousPrintedPages = new Map();
    const head = directChild(text, 'head');
    const source = head == null ? null : directChild(head, 'source');
    const pages = source?.getAttribute('pages') ?? '';
    const interval = /^\d+(?:\s*[-–]\s*\d+)?$/.test(pages) === true
      ? parsePageInterval(pages) : null;
    const firstLabel = source?.getAttribute('first-n') ?? null;
    const firstLabelIsValid = firstLabel != null && /^\d+$/.test(firstLabel) === true &&
      Number.isSafeInteger(Number(firstLabel)) === true && interval != null &&
      Number(firstLabel) !== interval.from &&
      parsePhysicalPageInterval(source?.getAttribute('facsimile-pages')) != null;
    if (firstLabel != null && firstLabelIsValid === false) {
      issues.push(`${filename}: source/@first-n requires a different Arabic first-page label, a nominal Arabic pages interval, and a facsimile-pages interval.`);
    }
    if (interval != null && (countByFacsimile === true || firstLabelIsValid === true)) {
      previousPrintedPages.set(text, {
        number: interval.from,
        label: firstLabelIsValid === true ? `${firstLabel} [${interval.from}]` : String(interval.from),
      });
    }
    Array.from(text.getElementsByTagName('poetry')).forEach(poetry => {
      if (orderByText === true && textEntryAncestor(poetry) !== text) return;
      if (poetry.hasAttribute('facs') !== true) return;
      const start = parseFacsimilePageNumber(poetry.getAttribute('facs'));
      const physical = parsePhysicalPageInterval(source?.getAttribute('facsimile-pages'));
      if (start == null || physical == null || start < physical.from - 1 || start > physical.to - 1) {
        issues.push(`${filename}: poetry/@facs requires a numeric JPEG within the text's facsimile-pages interval.`);
      }
      if (start != null) {
        Array.from(poetry.getElementsByTagName('pb')).forEach(pb => {
          const next = parseFacsimilePageNumber(pb.getAttribute('facs') ?? '');
          if (next != null && next <= start) {
            issues.push(`${filename}: a parallel poetry stream must advance beyond poetry/@facs.`);
          }
        });
      }
    });
    const visitedPagesByStream = new Map();
    Array.from(text.getElementsByTagName('pb')).forEach(pageBreak => {
      if (orderByText === true && textEntryAncestor(pageBreak) !== text) return;
      const stream = (orderByText === true ? poetryStreamAncestor(pageBreak) ?? noteAncestor(pageBreak) : noteAncestor(pageBreak) ?? poetryStreamAncestor(pageBreak)) ?? text;
      const visited = visitedPagesByStream.get(stream) ?? new Set();
      const facs = pageBreak.getAttribute('facs');
      if (facs != null && facs !== '') {
        if (visited.has(facs)) {
          issues.push(`${filename}: duplicate pb/@facs within one text stream: ${facs}.`);
        }
        visited.add(facs);
        visitedPagesByStream.set(stream, visited);
      }
      const previousPrintedPage = previousPrintedPages.get(stream) ?? null;
      const printedLabel = pageBreak.getAttribute('n');
      const originalPrintedPage =
        printedLabel == null ? null : parseArabicPageNumber(printedLabel);
      const correctedLabel = pageBreak.getAttribute('corrected-n');
      const hasCorrection = correctedLabel != null;
      const correctionIsValid = hasCorrection === true &&
        /^[1-9]\d*$/.test(correctedLabel) === true &&
        Number.isSafeInteger(Number(correctedLabel)) === true &&
        originalPrintedPage != null &&
        Number(correctedLabel) !== originalPrintedPage &&
        parseFacsimilePageNumber(pageBreak.getAttribute('facs') ?? '') != null;
      if (hasCorrection === true && correctionIsValid === false) {
        issues.push(`${filename}: pb/@corrected-n requires a different positive Arabic number, an Arabic pb/@n, and a numeric pb/@facs.`);
      }
      const printedPage = correctionIsValid === true
        ? Number(correctedLabel) : originalPrintedPage;
      const orderedLabel = correctionIsValid === true
        ? `${printedLabel} [${correctedLabel}]` : printedLabel;
      if (
        printedPage != null &&
        previousPrintedPage != null &&
        printedPage < previousPrintedPage.number
      ) {
        issues.push(
          `${filename}: pb/@n must not decrease within a text: ${previousPrintedPage.label} before ${orderedLabel}.`,
        );
      }
      if (printedPage != null) {
        previousPrintedPages.set(stream, { label: orderedLabel, number: printedPage });
      }
    });
  });

  textEntries(document).forEach(text => {
    const textId = text.getAttribute('id') ?? '(missing id)';
    const head = directChild(text, 'head');
    const source = head == null ? null : directChild(head, 'source');
    const pages = source?.getAttribute('pages') ?? null;
    const facsimilePages = source?.getAttribute('facsimile-pages') ?? null;
    const body = directChild(text, 'body');
    const front = directChild(text, 'front');
    const titleBlock = head == null ? null : directChild(head, 'titleblock');
    const physicalTransitions = [titleBlock, front, body].flatMap(node =>
      node == null ? [] : Array.from(node.getElementsByTagName('pb')));
    const pageBreakCount = new Set(physicalTransitions.map(pageBreak => {
      const facs = pageBreak.getAttribute('facs');
      return facs != null && facs !== '' ? facs : pageBreak;
    })).size;
    const sequenceValue = source?.getAttribute('facsimile-sequence') ?? null;
    if (orderByText === true || sequenceValue != null) {
      const sequence = (sequenceValue ?? '').trim().split(/\s+/).map(Number);
      const interval = parsePhysicalPageInterval(facsimilePages);
      const valid = orderByText === true && sequenceValue != null &&
        /^[1-9]\d*(?:\s+[1-9]\d*)*$/.test(sequenceValue.trim()) === true &&
        interval != null && sequence.every((page, index) =>
          Number.isSafeInteger(page) === true && page >= interval.from && page <= interval.to &&
          (index === 0 || page > sequence[index - 1]));
      if (valid === false) {
        issues.push(`${filename}: text ${textId} requires order="text" and a strictly increasing positive facsimile-sequence within facsimile-pages.`);
        return;
      }
      const owns = pb => textEntryAncestor(pb) === text;
      const mainTransitions = physicalTransitions.filter(pb => owns(pb) === true && noteAncestor(pb) == null);
      const actual = mainTransitions.map(pb => parseFacsimilePageNumber(pb.getAttribute('facs') ?? ''));
      const expected = sequence.slice(1).map(page => page - 1);
      if (actual.length !== expected.length || actual.some((page, index) => page !== expected[index])) {
        issues.push(`${filename}: text ${textId} must mark exactly the main-text transitions declared in facsimile-sequence.`);
      }
      Array.from(text.getElementsByTagName('pb')).filter(pb => owns(pb) === true && noteAncestor(pb) != null).forEach(pb => {
        const page = parseFacsimilePageNumber(pb.getAttribute('facs') ?? '');
        if (page == null || page < interval.from - 1 || page > interval.to - 1) {
          issues.push(`${filename}: text ${textId} note transition must lie within facsimile-pages.`);
        }
      });
      return;
    }
    if (countByFacsimile === true) {
      const interval = parsePhysicalPageInterval(facsimilePages);
      if (interval == null) {
        issues.push(`${filename}: text ${textId} requires a numeric facsimile-pages interval for count-by="facsimile".`);
        return;
      }
      const actualFacsimiles = new Set(physicalTransitions.map(pageBreak =>
        parseFacsimilePageNumber(pageBreak.getAttribute('facs') ?? '')));
      if (actualFacsimiles.size !== interval.to - interval.from ||
          Array.from(actualFacsimiles).some(page =>
            page == null || page < interval.from || page >= interval.to)) {
        issues.push(`${filename}: text ${textId} must mark every physical transition in facsimile-pages="${facsimilePages}" exactly once (parallel note streams may repeat a transition).`);
      }
      return;
    }
    const intervalSource = pages ?? facsimilePages;
    const expected = expectedPageBreakCount(intervalSource);
    const ignorePageBreakCount =
      ignoresTest(work, 'pagebreak-count') ||
      ignoresTest(text, 'pagebreak-count');

    if (expected == null) {
      if (pages != null && pages.trim() !== '') {
        issues.push(
          `${filename}: text ${textId} has an uninterpretable pages value: ${pages}.`,
        );
      } else if (pageBreakCount > 0 && !ignorePageBreakCount) {
        issues.push(
          `${filename}: text ${textId} has ${pageBreakCount} <pb> elements, but no simple pages interval.`,
        );
      }
      return;
    }
    if (ignorePageBreakCount) {
      return;
    }
    if (pageBreakCount !== expected) {
      const intervalLabel = pages == null ? 'facsimile-pages' : 'pages';
      issues.push(
        `${filename}: text ${textId} with ${intervalLabel}="${intervalSource}" requires ${expected} <pb> elements, but found ${pageBreakCount}.`,
      );
    }
  });

  return issues;
};

export {
  checksForWorkXml,
  collectBodyLinkIssues,
  collectStandaloneFootnoteIssues,
  collectPageBreakIssues,
  collectSourcePolicyIssues,
  collectSourceStructureIssues,
  collectFacsimilePageSourceIssues,
  collectSourceAuthorIssues,
  collectAnthologySourceIssues,
  repeatedTitleIssue,
  collectRedundantTextTitleMetadataIssues,
  collectSingleLineSubtitleIssues,
  collectShortTitleBlockIssues,
  collectSubtitleLinkIssues,
  collectTextStructureIssues,
  parseWorkXml,
};
