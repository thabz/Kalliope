import crypto from 'crypto';
import fs from 'fs';
import { DOMParser, XMLSerializer } from '@xmldom/xmldom';
import { metricalDiagramsAsNonVerse } from './metrical-diagrams.js';

const elementChildren = (node, name = null) =>
  Array.from(node?.childNodes ?? []).filter(
    child => child.nodeType === 1 && (name == null || child.nodeName === name),
  );

const directChild = (node, name) => elementChildren(node, name)[0] ?? null;

const containingTextEntry = node => {
  let parent = node?.parentNode;
  while (parent != null) {
    if ((parent.nodeName === 'text' || parent.nodeName === 'prose') &&
      directChild(parent, 'head') != null && directChild(parent, 'body') != null) {
      return parent;
    }
    parent = parent.parentNode;
  }
  return null;
};

const parseXml = xml => new DOMParser().parseFromString(xml, 'text/xml');

const serializeChildren = node => {
  const serializer = new XMLSerializer();
  return Array.from(node?.childNodes ?? [])
    .map(child => serializer.serializeToString(child))
    .join('');
};

const isPoetryBlock = node => node.nodeName === 'poetry';

// A nested text owns its own poetry. Parent entries retain only their direct
// textual stream, including poems inside notes belonging to that stream.
const ownedPoetryBlocks = entry => Array.from(entry.getElementsByTagName('poetry'))
  .filter(poetry => {
    let ancestor = poetry.parentNode;
    while (ancestor != null && ancestor !== entry) {
      if (['text', 'prose'].includes(ancestor.nodeName) === true &&
        directChild(ancestor, 'head') != null && directChild(ancestor, 'body') != null) {
        return false;
      }
      ancestor = ancestor.parentNode;
    }
    return ancestor === entry;
  });

const pageBreakKey = markup => /\bfacs="([^"]+)"/u.exec(markup)?.[1] ?? markup;

const explicitPageBreaks = node => {
  let stream = node;
  while (stream.parentNode != null &&
    ['body', 'front', 'note', 'footnote'].includes(stream.nodeName) === false) {
    stream = stream.parentNode;
  }
  return new Set((stripNotes(serializeChildren(stream)).match(/<pb\b[^>]*\/>/gu) ?? [])
    .map(pageBreakKey));
};

// Older texts can record a physical transition only inside an attached note.
// Keep it in the parent stream unless that stream has its own marker for the page.
const hasIndependentNoteStreams = node => {
  const root = node.ownerDocument?.documentElement;
  return directChild(directChild(root, 'workhead'), 'pagebreaks')?.getAttribute('order') === 'text';
};

const inheritedNotePageBreaks = note => {
  if (hasIndependentNoteStreams(note) === true) return [];
  const explicit = explicitPageBreaks(note.parentNode);
  const serializer = new XMLSerializer();
  return Array.from(note.getElementsByTagName('pb')).filter(pageBreak =>
    explicit.has(pageBreakKey(serializer.serializeToString(pageBreak))) === false);
};

// Match complete outer note blocks, including nested notes. A non-greedy
// regular expression ends at an inner closing tag and leaks the outer tail.
const replaceNoteBlocks = (text, replacement) => {
  const tags = /<\/?(?:note|footnote)\b[^>]*>/gu;
  let depth = 0;
  let start = 0;
  let cursor = 0;
  let output = '';
  for (const match of text.matchAll(tags)) {
    const closing = match[0].startsWith('</');
    const empty = match[0].endsWith('/>');
    if (depth === 0) {
      if (closing) continue;
      if (empty) {
        output += text.slice(cursor, match.index) + replacement(match[0]);
        cursor = match.index + match[0].length;
        continue;
      }
      start = match.index;
      depth = 1;
    } else if (closing) {
      depth -= 1;
      if (depth === 0) {
        const end = match.index + match[0].length;
        output += text.slice(cursor, start) + replacement(text.slice(start, end));
        cursor = end;
      }
    } else if (!empty) {
      depth += 1;
    }
  }
  return output + text.slice(cursor);
};

const serializeWithoutNoteText = node => {
  const raw = serializeChildren(node);
  if (hasIndependentNoteStreams(node) === true) return stripNotes(raw);
  if (/<(?:note|footnote)\b/u.test(raw) === false) return raw;
  const explicit = explicitPageBreaks(node);
  return replaceNoteBlocks(raw,
    note => (note.match(/<pb\b[^>]*\/>/gu) ?? [])
      .filter(pageBreak => explicit.has(pageBreakKey(pageBreak)) === false)
      .join(''));
};

const serializeVerseLines = node => {
  const serialized = metricalDiagramsAsNonVerse(serializeWithoutNoteText(node));
  return ['note', 'footnote'].includes(node.parentNode?.nodeName)
    ? serialized.replace(/<br\s*\/>\r?\n?/gu, '\n')
    : serialized;
};

const stripNotes = text =>
  replaceNoteBlocks(text, () => '');

const normalizeLine = line =>
  stripNotes(line)
    .replace(/<pb\b[^>]*\/>/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/[ \t]+/g, ' ')
    .trim();

const visibleLines = text =>
  stripNotes(text)
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map(normalizeLine)
    .filter(Boolean);

const parseSimplePages = pages => {
  const match = /^(\d+|[ivxlcdm]+)(?:[-–](\d+|[ivxlcdm]+))?$/i.exec(pages ?? '');
  if (match == null) return null;
  const roman = /^[ivxlcdm]+$/i.test(match[1]);
  if (roman !== /^[ivxlcdm]+$/i.test(match[2] ?? match[1])) return null;
  const romanValue = value => {
    const values = { i: 1, v: 5, x: 10, l: 50, c: 100, d: 500, m: 1000 };
    return value.toLowerCase().split('').reduce((sum, character, index, chars) => {
      const current = values[character];
      return sum + (current < (values[chars[index + 1]] ?? 0) ? -current : current);
    }, 0);
  };
  const toRoman = number => {
    const pairs = [['m', 1000], ['cm', 900], ['d', 500], ['cd', 400], ['c', 100], ['xc', 90], ['l', 50], ['xl', 40], ['x', 10], ['ix', 9], ['v', 5], ['iv', 4], ['i', 1]];
    let result = '';
    for (const [glyph, value] of pairs) while (number >= value) { result += glyph; number -= value; }
    return match[1] === match[1].toUpperCase() ? result.toUpperCase() : result;
  };
  const from = roman ? romanValue(match[1]) : Number(match[1]);
  const to = roman ? romanValue(match[2] ?? match[1]) : Number(match[2] ?? match[1]);
  return to < from ? null : {
    from,
    to,
    label: number => {
      if (number === from) return match[1];
      if (number === to && match[2] != null) return match[2];
      return roman ? toRoman(number) : String(number);
    },
  };
};

const textEntries = document => {
  const entries = Array.from(document.getElementsByTagName('text'));
  const prose = Array.from(document.getElementsByTagName('prose')).filter(
    node => directChild(node, 'head') != null && directChild(node, 'body') != null,
  );
  return [...entries, ...prose];
};

const incrementFacsimile = (facsimile, offset) => {
  const match = /^(\d+)(\.jpg)$/i.exec(facsimile ?? '');
  if (match == null) return null;
  return `${String(Number(match[1]) + offset).padStart(match[1].length, '0')}${match[2]}`;
};

const sourceForText = (workhead, source) => {
  const wanted = source?.getAttribute('in') ?? 'default';
  return elementChildren(workhead, 'source').find(
    candidate => (candidate.getAttribute('id') ?? 'default') === wanted,
  ) ?? null;
};

const facsimileBeforeFirstPb = (source, workSource, firstPb, printedPage) => {
  const sequenceFirst = source?.getAttribute('facsimile-sequence')?.trim().split(/\s+/)[0];
  const explicit = sequenceFirst ?? source?.getAttribute('facsimile-pages') ?? '';
  const explicitFirst = /^(\d+)/.exec(explicit)?.[1];
  if (explicitFirst != null) return `${String(Number(explicitFirst) - 1).padStart(3, '0')}.jpg`;
  const offset = workSource?.getAttribute('facsimile-pages-offset');
  if (/^-?\d+$/.test(offset ?? '') && /^\d+$/.test(printedPage ?? '')) {
    const pdfPage = Number(printedPage) + Number(offset);
    return `${String(pdfPage - 1).padStart(3, '0')}.jpg`;
  }
  const facs = firstPb?.getAttribute('facs') ?? '';
  const match = /^(\d+)\.jpg$/i.exec(facs);
  if (match == null) return null;
  return `${String(Number(match[1]) - 1).padStart(match[1].length, '0')}.jpg`;
};

const splitBodyPages = (body, { noteNeutral = false, independentNotes = false } = {}) => {
  // Embedded texts render their bodies in context, but not their metadata.
  const serialized = (independentNotes === true ? stripNotes(serializeChildren(body)) : noteNeutral ? serializeWithoutNoteText(body) : serializeChildren(body))
    .replace(/<head\b[^>]*>[\s\S]*?<\/head>/gu, '');
  const pattern = /<pb\b([^>]*)\/>|<poetry\b([^>]*\bfacs="[^"]*"[^>]*)>/g;
  const pages = [];
  let cursor = 0;
  let transition = null;
  for (const match of serialized.matchAll(pattern)) {
    pages.push({ content: serialized.slice(cursor, match.index), transition });
    const attributes = match[1] ?? match[2];
    const n = /(?:^|\s)n="([^"]*)"/.exec(attributes)?.[1] ?? null;
    const correctedN = /(?:^|\s)corrected-n="([^"]*)"/.exec(attributes)?.[1] ?? null;
    const facs = /(?:^|\s)facs="([^"]*)"/.exec(attributes)?.[1] ?? null;
    const before = serialized.slice(Math.max(0, match.index - 1), match.index);
    const afterIndex = match.index + match[0].length;
    const after = serialized.slice(afterIndex, afterIndex + 1);
    transition = {
      markup: match[0],
      printed_page: n,
      ...(correctedN == null ? {} : { corrected_page: correctedN }),
      facsimile: facs,
      kind: match[2] != null ? 'poetry-start' : /[\p{L}\p{N}]/u.test(before) && /[\p{L}\p{N}]/u.test(after)
        ? 'pb-within-word'
        : 'pb',
    };
    cursor = afterIndex;
  }
  pages.push({ content: serialized.slice(cursor), transition });
  return pages;
};

const buildPageInventory = ({ xml, workFile = null, includeExpectedPages = true }) => {
  const document = parseXml(xml);
  const rows = [];
  const workhead = directChild(document.documentElement, 'workhead');
  const countByFacsimile = directChild(workhead, 'pagebreaks')
    ?.getAttribute('count-by') === 'facsimile';
  const orderByText = directChild(workhead, 'pagebreaks')?.getAttribute('order') === 'text';
  for (const entry of textEntries(document)) {
    const textId = entry.getAttribute('id') ?? '';
    const head = directChild(entry, 'head');
    const source = directChild(head, 'source');
    const pages = source?.getAttribute('pages') ?? '';
    const interval = parseSimplePages(pages);
    const body = directChild(entry, 'body') ?? directChild(entry, 'front');
    if (body == null) continue;
    const ownBody = body.cloneNode(true);
    if (orderByText === true) {
      [...Array.from(ownBody.getElementsByTagName('text')), ...Array.from(ownBody.getElementsByTagName('prose'))].forEach(child => {
        if (directChild(child, 'head') != null && directChild(child, 'body') != null) child.parentNode?.removeChild(child);
      });
    }
    // A title block may span pages before the first verse. Keep ordinary
    // single-page headings out of the body's first-line anchor.
    const titleBlock = directChild(head, 'titleblock');
    let pageStream = ownBody;
    if (titleBlock != null && /<pb\b/u.test(stripNotes(serializeChildren(titleBlock)))) {
      pageStream = ownBody.cloneNode(true);
      pageStream.insertBefore(document.createTextNode('\n'), pageStream.firstChild);
      pageStream.insertBefore(titleBlock.cloneNode(true), pageStream.firstChild);
    }
    const bodyPages = splitBodyPages(pageStream, { noteNeutral: true, independentNotes: orderByText });
    const pbs = Array.from(pageStream.getElementsByTagName('pb'));
    const nominalFirstPage = interval?.label(interval.from) ?? (pages || null);
    const firstPrintedPage = source?.getAttribute('first-n') ?? nominalFirstPage;
    const firstFacsimile = facsimileBeforeFirstPb(
      source,
      sourceForText(workhead, source),
      pbs[0],
      nominalFirstPage,
    );
    let actualSlots = bodyPages.map((page, index) => ({
      page,
      printedPage: index === 0 ? firstPrintedPage : page.transition?.printed_page,
      correctedPage: index === 0
        ? (firstPrintedPage !== nominalFirstPage ? nominalFirstPage : null)
        : page.transition?.corrected_page,
      facsimile: index === 0 ? firstFacsimile : page.transition?.facsimile,
      expectedTransition: index === 0 ? 'text-start' : page.transition?.kind,
    }));
    if (bodyPages.some(page => page.transition?.kind === 'poetry-start')) {
      const merged = new Map();
      actualSlots.forEach(slot => {
        if (slot.expectedTransition === 'poetry-start' && interval != null && firstFacsimile != null) {
          const offset = Number.parseInt(slot.facsimile, 10) - Number.parseInt(firstFacsimile, 10);
          slot.printedPage = interval.label(interval.from + offset);
        }
        const existing = merged.get(slot.facsimile);
        if (existing == null) {
          merged.set(slot.facsimile, slot);
        } else {
          existing.page = { ...existing.page, content: existing.page.content + '\n' + slot.page.content };
          if (existing.printedPage == null) existing.printedPage = slot.printedPage;
        }
      });
      actualSlots = Array.from(merged.values()).sort((a, b) => Number.parseInt(a.facsimile, 10) - Number.parseInt(b.facsimile, 10));
    }
    if (orderByText === true) {
      // Nested notes and parallel quotations inherit their anchor page, but
      // their transitions never advance the containing stream.
      const isIndependentStream = node =>
        ['note', 'footnote'].includes(node.nodeName) === true ||
        (node.nodeName === 'poetry' && node.hasAttribute('facs') === true);
      const collectStream = (stream, initialFacsimile) => {
        const ownStream = stream.cloneNode(true);
        const removeIndependentChildren = node => {
          Array.from(node.childNodes ?? []).forEach(child => {
            if (isIndependentStream(child) === true) node.removeChild(child);
            else removeIndependentChildren(child);
          });
        };
        removeIndependentChildren(ownStream);
        splitBodyPages(ownStream).forEach((page, index) => {
          const facsimile = index === 0 ? initialFacsimile : page.transition?.facsimile;
          const existing = actualSlots.find(slot => slot.facsimile === facsimile);
          if (existing != null) existing.page.content += '\n' + page.content;
          else actualSlots.push({ page, facsimile, printedPage: page.transition?.printed_page ?? null,
            expectedTransition: 'note-page' });
        });
        let activeFacsimile = initialFacsimile;
        const visit = node => {
          if (node.nodeName === 'pb') activeFacsimile = node.getAttribute('facs');
          if (isIndependentStream(node) === true) {
            collectStream(node, node.nodeName === 'poetry' ? node.getAttribute('facs') : activeFacsimile);
            return;
          }
          Array.from(node.childNodes ?? []).forEach(visit);
        };
        Array.from(stream.childNodes ?? []).forEach(visit);
      };
      let activeFacsimile = firstFacsimile;
      const visit = node => {
        if (node.nodeName === 'pb') activeFacsimile = node.getAttribute('facs');
        if (['note', 'footnote'].includes(node.nodeName) === true) {
          collectStream(node, activeFacsimile);
          return;
        }
        Array.from(node.childNodes ?? []).forEach(visit);
      };
      if (head != null) visit(head);
      activeFacsimile = firstFacsimile;
      visit(ownBody);
      actualSlots.sort((a, b) => Number.parseInt(a.facsimile, 10) - Number.parseInt(b.facsimile, 10));
    }
    let slots = actualSlots;
    const physicalInterval = parseSimplePages(source?.getAttribute('facsimile-pages'));
    if (includeExpectedPages === true && orderByText === true) {
      const sequence = (source?.getAttribute('facsimile-sequence') ?? '').trim().split(/\s+/).filter(value => /^[1-9]\d*$/.test(value));
      const existing = new Set(actualSlots.map(slot => slot.facsimile));
      slots = [...actualSlots];
      sequence.forEach(value => {
        const facsimile = `${String(Number(value) - 1).padStart(3, '0')}.jpg`;
        if (existing.has(facsimile) === false) slots.push({ page: { content: '' }, facsimile, printedPage: null, expectedTransition: 'pb' });
      });
      slots.sort((a, b) => Number.parseInt(a.facsimile, 10) - Number.parseInt(b.facsimile, 10));
    } else if (includeExpectedPages === true && countByFacsimile === true && physicalInterval != null) {
      const actualByFacsimile = new Map(actualSlots.map(slot => [slot.facsimile, slot]));
      const expectedFacsimiles = Array.from(
        { length: physicalInterval.to - physicalInterval.from + 1 },
        (_, index) => incrementFacsimile(firstFacsimile, index),
      );
      slots = expectedFacsimiles.map((facsimile, index) => actualByFacsimile.get(facsimile) ?? {
        page: { content: '', transition: null }, printedPage: null, facsimile,
        expectedTransition: index === 0 ? 'text-start' : 'pb',
      });
      const expectedSet = new Set(expectedFacsimiles);
      slots.push(...actualSlots.filter(slot => expectedSet.has(slot.facsimile) === false));
    } else if (includeExpectedPages === true && interval != null) {
      const expectedLabels = Array.from(
        { length: interval.to - interval.from + 1 },
        (_, index) => interval.label(interval.from + index),
      );
      const actualByLabel = new Map(actualSlots.map(slot => [slot.correctedPage ?? slot.printedPage, slot]));
      slots = expectedLabels.map((printedPage, index) => {
        const actual = actualByLabel.get(printedPage);
        return actual ?? {
          page: { content: '', transition: null },
          printedPage,
          facsimile: incrementFacsimile(firstFacsimile, index),
          expectedTransition: index === 0 ? 'text-start' : 'pb',
        };
      });
      const expectedSet = new Set(expectedLabels);
      slots.push(...actualSlots.filter(slot => !expectedSet.has(slot.correctedPage ?? slot.printedPage)));
    }
    slots.forEach((slot, index) => {
      const { page, printedPage } = slot;
      const lines = visibleLines(page.content);
      rows.push({
        work_file: workFile,
        text_id: textId,
        ...(containingTextEntry(entry) == null ? {} : {
          parent_text_id: containingTextEntry(entry).getAttribute('id'),
        }),
        printed_page: printedPage,
        ...(slot.correctedPage == null ? {} : { corrected_page: slot.correctedPage }),
        facsimile: slot.facsimile ?? incrementFacsimile(firstFacsimile, index),
        first_line: lines[0] ?? '',
        last_line: lines.at(-1) ?? '',
        expected_transition: slot.expectedTransition ?? 'pb',
        status: 'pending',
        reviewer: null,
        disposition: null,
        typography_status: 'pending',
        typography_disposition: null,
      });
    });
  }
  return rows;
};

const inventoryKey = row => `${row.text_id}:${row.facsimile ?? row.printed_page}`;

const auditPageInventory = ({ xml, inventory }) => {
  const actual = buildPageInventory({ xml, includeExpectedPages: false });
  const actualByKey = new Map(actual.map(row => [inventoryKey(row), row]));
  const issues = [];
  const orderExceptions = new Set(
    inventory
      .filter(row => row.order_exception && row.disposition)
      .map(inventoryKey),
  );
  const actualKeys = new Set();
  let previousFacsimile = null;
  const orderByText = directChild(directChild(parseXml(xml).documentElement, 'workhead'), 'pagebreaks')?.getAttribute('order') === 'text';
  let previousTextId = null;
  const previousPrintedByText = new Map();
  actual.forEach(row => {
    if (orderByText === true && previousTextId !== row.text_id) previousFacsimile = null;
    previousTextId = row.text_id;
    const key = inventoryKey(row);
    if (actualKeys.has(key)) issues.push({ rule: 'duplicate-xml-page', key });
    actualKeys.add(key);
    const facsimileNumber = /^(\d+)\.jpg$/i.exec(row.facsimile ?? '')?.[1];
    // Parent rows already include embedded bodies in physical page order.
    // A second inventory of the child must not rewind the surrounding stream.
    if (facsimileNumber != null && row.parent_text_id == null) {
      const number = Number(facsimileNumber);
      if (previousFacsimile != null && number < previousFacsimile.number && !orderExceptions.has(key)) {
        issues.push({ rule: 'decreasing-facsimile', key, previous: previousFacsimile.label, actual: row.facsimile });
      }
      previousFacsimile = { number, label: row.facsimile };
    }
    const orderedPage = row.corrected_page ?? row.printed_page;
    if (/^\d+$/.test(orderedPage ?? '')) {
      const number = Number(orderedPage);
      const previous = previousPrintedByText.get(row.text_id);
      if (previous != null && number < previous.number && !orderExceptions.has(key)) {
        issues.push({ rule: 'decreasing-printed-page', key, previous: previous.label, actual: row.printed_page });
      }
      previousPrintedByText.set(row.text_id, { number, label: row.printed_page });
    }
  });
  const seen = new Set();
  for (const expected of inventory) {
    const key = inventoryKey(expected);
    if (seen.has(key)) issues.push({ rule: 'duplicate-inventory-page', key });
    seen.add(key);
    const found = actualByKey.get(key);
    if (found == null) {
      issues.push({ rule: 'missing-xml-page', key });
      continue;
    }
    for (const field of ['printed_page', 'corrected_page', 'facsimile', 'first_line', 'last_line', 'expected_transition']) {
      if ((expected[field] ?? null) !== (found[field] ?? null)) {
        issues.push({
          rule: `mismatched-${field.replaceAll('_', '-')}`,
          key,
          expected: expected[field] ?? null,
          actual: found[field] ?? null,
        });
      }
    }
    if (expected.status !== 'reviewed') {
      issues.push({ rule: 'page-not-reviewed', key, status: expected.status ?? null });
    } else {
      if (!expected.reviewer) issues.push({ rule: 'missing-page-reviewer', key });
      if (!expected.disposition) issues.push({ rule: 'missing-page-disposition', key });
    }
    if (expected.typography_status !== 'reviewed') {
      issues.push({
        rule: 'typography-not-reviewed',
        key,
        status: expected.typography_status ?? null,
      });
    } else if (!expected.typography_disposition) {
      issues.push({ rule: 'missing-typography-disposition', key });
    }
    if (expected.order_exception && !expected.disposition) {
      issues.push({ rule: 'undocumented-order-exception', key });
    }
  }
  for (const row of actual) {
    const key = inventoryKey(row);
    if (!seen.has(key)) issues.push({ rule: 'missing-inventory-page', key });
  }
  return { status: issues.length === 0 ? 'ok' : 'issues', page_count: actual.length, issues };
};

const readJsonLines = filename => {
  if (!fs.existsSync(filename)) return [];
  return fs.readFileSync(filename, 'utf8').split(/\r?\n/).filter(Boolean).map((line, index) => {
    try { return JSON.parse(line); }
    catch (error) { throw new Error(`${filename}:${index + 1}: ${error.message}`); }
  });
};

const writeJsonLines = (filename, rows) => {
  fs.writeFileSync(filename, rows.map(row => JSON.stringify(row)).join('\n') + (rows.length ? '\n' : ''));
};

const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');

export {
  auditPageInventory,
  buildPageInventory,
  containingTextEntry,
  directChild,
  elementChildren,
  inheritedNotePageBreaks,
  isPoetryBlock,
  serializeVerseLines,
  normalizeLine,
  ownedPoetryBlocks,
  parseSimplePages,
  parseXml,
  readJsonLines,
  serializeChildren,
  sha256,
  splitBodyPages,
  textEntries,
  visibleLines,
  writeJsonLines,
};
