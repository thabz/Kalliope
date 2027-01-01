import { escapeXml } from '../libs/helpers.js';
import {
  getChildByTagName,
  getChildrenByTagName,
  getChildren,
  safeGetAttr,
  safeGetInnerXMLWithout,
} from './xml.js';

const kbDigitalPermalink = (recordId) =>
  `https://soeg.kb.dk/permalink/45KBDK_KGL/1o797oc/alma${encodeURIComponent(recordId)}`;

const normalizeUrl = (url) => (url == null ? null : url.trim());

const isRexUrl = (url) => {
  if (url == null || url.length === 0) {
    return false;
  }
  try {
    const parsedUrl = new URL(url);
    return (
      parsedUrl.hostname.includes('rexlibris.kb.dk') ||
      parsedUrl.pathname.includes('/search/eng') ||
      parsedUrl.pathname.includes('/work/')
    );
  } catch {
    return /rexlibris\.kb\.dk/i.test(url);
  }
};

const isDirectPdfUrl = (url) => {
  if (url == null || url.length === 0) {
    return false;
  }
  try {
    const parsedUrl = new URL(url);
    return parsedUrl.pathname.toLowerCase().endsWith('.pdf');
  } catch {
    return /\.pdf(?:[?#]|$)/i.test(url);
  }
};

const scoreDigitalUrl = (url) => {
  if (isRexUrl(url)) {
    return 3;
  }
  if (isDirectPdfUrl(url)) {
    return 1;
  }
  return 2;
};

const preferPreferredDigitalUrl = (urls) => {
  if (!Array.isArray(urls)) {
    const normalizedUrl = normalizeUrl(urls);
    return normalizedUrl == null || normalizedUrl.length === 0 ? null : normalizedUrl;
  }
  let digitalUrl = null;
  let bestScore = -1;
  for (const candidate of urls) {
    const candidateUrl = normalizeUrl(candidate);
    if (candidateUrl == null || candidateUrl.length === 0) {
      continue;
    }
    const score = scoreDigitalUrl(candidateUrl);
    if (score > bestScore) {
      digitalUrl = candidateUrl;
      bestScore = score;
    }
  }
  return digitalUrl;
};

const getKbAlmaIdentifier = (sourceNode) => {
  const identifiersNode = getChildByTagName(sourceNode, 'identifiers');
  const kbAlmaNode = getChildByTagName(identifiersNode, 'kb-alma');
  const recordId = kbAlmaNode?.textContent?.trim();
  return recordId == null || recordId.length === 0 ? null : recordId;
};

export const resolveSourceDigitalUrl = ({
  sourceNode,
  inheritedDigitalUrl,
}) => {
  const explicitDigitalUrl =
    sourceNode == null ? null : safeGetAttr(sourceNode, 'href');
  if (explicitDigitalUrl != null && explicitDigitalUrl.length > 0) {
    return explicitDigitalUrl.trim();
  }
  const kbAlma = getKbAlmaIdentifier(sourceNode);
  if (kbAlma != null) {
    return kbDigitalPermalink(kbAlma);
  }
  return preferPreferredDigitalUrl(inheritedDigitalUrl);
};

export const collectSourceDigitalUrl = (sourceNode) => {
  if (sourceNode == null) {
    return null;
  }
  const explicitDigitalUrl = normalizeUrl(safeGetAttr(sourceNode, 'href'));
  if (explicitDigitalUrl != null && explicitDigitalUrl.length > 0) {
    return explicitDigitalUrl;
  }
  const kbAlma = getKbAlmaIdentifier(sourceNode);
  return kbAlma == null ? null : kbDigitalPermalink(kbAlma);
};

export const resolveSourceDigitalUrlForText = ({
  sourceNode,
  sourceForText,
}) => {
  const inheritedDigitalUrl =
    sourceForText == null ? null : sourceForText.digitalUrl;
  return resolveSourceDigitalUrl({
    sourceNode,
    inheritedDigitalUrl,
  });
};

export const facsimileOwner = (sourceNode, inheritedSource) => {
  const poetId = safeGetAttr(sourceNode, 'facsimile-poet') ??
    (safeGetAttr(sourceNode, 'facsimile') == null ? inheritedSource?.facsimilePoetId : null);
  return poetId == null ? {} : { facsimilePoetId: poetId };
};

export const resolveSourceFacsimileForText = ({
  sourceNode,
  sourceForText,
}) => {
  let facsimile =
    safeGetAttr(sourceNode, 'facsimile') ?? sourceForText?.facsimile ?? null;
  if (facsimile != null) {
    facsimile = facsimile.replace(/\.pdf$/, '');
  }
  const pageCount = safeGetAttr(sourceNode, 'facsimile-pages-num');
  const pagesOffset = safeGetAttr(sourceNode, 'facsimile-pages-offset');
  return {
    facsimile,
    ...facsimileOwner(sourceNode, sourceForText),
    facsimilePageCount:
      pageCount == null
        ? (sourceForText?.facsimilePageCount ?? null)
        : parseInt(pageCount, 10),
    facsimilePagesOffset:
      pagesOffset == null
        ? (sourceForText?.facsimilePagesOffset ?? null)
        : parseInt(pagesOffset, 10),
  };
};

const personRoles = { author: 'authors', editor: 'editors', translator: 'translators' };
const bibliographyFields = ['title', 'edition', 'volume', 'place', 'publisher', 'printer', 'year', 'publication-year'];
const pureYearPattern = /^\d+$/;
const escapeRegExp = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export { escapeXml };

export const parseSourceBibliography = sourceNode => {
  const children = getChildren(sourceNode) ?? [];
  const bibliographicChildren = children.filter(child =>
    Object.hasOwn(personRoles, child.tagName) || bibliographyFields.includes(child.tagName)
  );
  if (bibliographicChildren.length === 0) {
    return null;
  }
  const bibliography = {};
  for (const child of children) {
    if (child.tagName === 'identifiers') {
      continue;
    }
    const value = child.textContent.trim();
    if (value.length === 0 || (getChildren(child) ?? []).length > 0) {
      throw new Error(`Bibliografisk kildefelt <${child.tagName}> skal indeholde ikke-tom tekst.`);
    }
    if (Object.hasOwn(personRoles, child.tagName)) {
      const role = personRoles[child.tagName];
      const id = safeGetAttr(child, 'id');
      const type = safeGetAttr(child, 'type');
      const realname = safeGetAttr(child, 'realname')?.trim();
      if (realname != null && (child.tagName !== 'author' || realname.length === 0)) {
        throw new Error('Bibliografisk realname kræver ikke-tom tekst på <author>.');
      }
      if (type != null && (child.tagName !== 'editor' || type !== 'editor')) {
        throw new Error(`Ugyldig bibliografisk persontype: ${type}.`);
      }
      bibliography[role] ??= [];
      bibliography[role].push({
        name: value,
        ...(id == null ? {} : { id }),
        ...(type == null ? {} : { type }),
        ...(realname == null ? {} : { realname }),
      });
    } else if (bibliographyFields.includes(child.tagName)) {
      if (bibliography[child.tagName] != null) {
        throw new Error(`Gentaget bibliografisk kildefelt <${child.tagName}>.`);
      }
      bibliography[child.tagName] = value;
    } else {
      throw new Error(`Ukendt bibliografisk kildefelt <${child.tagName}>.`);
    }
  }
  const publicationYear = bibliography['publication-year'];
  if (publicationYear != null && pureYearPattern.test(publicationYear) === false) {
    throw new Error('Bibliografisk <publication-year> skal være et rent årstal uden parenteser.');
  }
  if (publicationYear != null && bibliography.year != null && pureYearPattern.test(bibliography.year) === false) {
    throw new Error('Bibliografisk <year> skal være et rent årstal, når <publication-year> angives.');
  }
  const hasFreeText = Array.from(sourceNode.childNodes).some(child =>
    (child.nodeType === 3 || child.nodeType === 4) && child.textContent.trim().length > 0
  );
  if (hasFreeText || bibliography.title == null) {
    throw new Error('En struktureret kilde kræver en titel og må ikke indeholde fritekst.');
  }
  return bibliography;
};

const issueDate = new Intl.DateTimeFormat('da-DK', {
  day: 'numeric', month: 'long', timeZone: 'UTC',
});

const sourceIssues = (sourceNode, issue) => {
  const numbers = issue.trim().split(/\s+/);
  const dates = getChildByTagName(sourceNode.parentNode, 'dates');
  const published = getChildrenByTagName(dates, 'published') ?? [];
  if (numbers.length !== published.length) {
    throw new Error('source/@issue kræver én <published> pr. nummer.');
  }
  return numbers.map((number, index) => {
    const date = published[index].textContent.trim();
    if (!/^[1-9]\d*$/.test(number) || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) {
      throw new Error(`Ugyldigt nummer eller udgivelsesdato: ${number}, ${date}.`);
    }
    return { number, date };
  });
};

// Return the same inline XML consumed by TextInline for legacy references.
export const formatSourceBibliography = (bibliography, poets = new Map(), {
  workId = null,
  volumeLabel = 'bind',
} = {}) => {
  const personName = person => {
    const name = escapeXml(person.name) +
      (person.realname == null ? '' : ` (${escapeXml(person.realname)})`);
    return person.id != null && poets.has(person.id)
      ? `<a poet="${escapeXml(person.id)}">${name}</a>` : name;
  };
  const names = people => {
    const rendered = people.map(personName);
    return rendered.length < 2 ? rendered.join('')
      : `${rendered.slice(0, -1).join(', ')} og ${rendered.at(-1)}`;
  };
  const authors = bibliography.authors ?? [];
  const publicationYear = bibliography['publication-year'];
  const year = bibliography.year;
  const titleHasYear = year != null &&
    new RegExp(`(?:^|\\D)${escapeRegExp(year)}(?:$|\\D)`).test(bibliography.title);
  const displayTitle = publicationYear != null && year != null && titleHasYear === false
    ? `${bibliography.title}${/[.!?]$/.test(bibliography.title) ? ' ' : '. '}${year}`
    : bibliography.title;
  const title = `<i>${escapeXml(displayTitle)}</i>`;
  const linkedTitle = workId == null ? title : `<a work="${escapeXml(workId)}">${title}</a>`;
  const parts = [`${authors.length === 0 ? '' : `${names(authors)}: `}${linkedTitle}`];
  const editorGroups = new Map();
  for (const editor of bibliography.editors ?? []) {
    const label = editor.type === 'editor' ? 'red. af' : 'udg. af';
    if (!editorGroups.has(label)) {
      editorGroups.set(label, []);
    }
    editorGroups.get(label).push(editor);
  }
  for (const [label, editors] of editorGroups) {
    parts.push(`${label} ${names(editors)}`);
  }
  const translators = bibliography.translators ?? [];
  if (translators.length > 0) {
    parts.push(`overs. af ${names(translators)}`);
  }
  if (bibliography.edition != null) parts.push(escapeXml(bibliography.edition));
  if (bibliography.volume != null) parts.push(`${volumeLabel} ${escapeXml(bibliography.volume)}`);
  const imprint = bibliography.publisher != null ? escapeXml(bibliography.publisher)
    : bibliography.printer == null ? null : `trykt hos ${escapeXml(bibliography.printer)}`;
  if (bibliography.place != null) {
    parts.push(`${escapeXml(bibliography.place)}${imprint == null ? '' : `: ${imprint}`}`);
  } else if (imprint != null) {
    parts.push(imprint);
  }
  if (publicationYear != null) {
    parts.push(`[${escapeXml(publicationYear)}]`);
  } else if (year != null) {
    parts.push(escapeXml(year));
  }
  for (const { number, date } of bibliography.issues ?? []) {
    const dateYear = date.slice(0, 4);
    const suffix = dateYear === (publicationYear ?? year) ? '' : ` ${dateYear}`;
    parts.push(`nr. ${number} (${issueDate.format(new Date(date))}${suffix})`);
  }
  return `${parts.join(', ').replace(/\.$/, '')}.`;
};

export const resolveSourceReference = ({ sourceNode, inheritedSource, poets }) => {
  const bibliography = parseSourceBibliography(sourceNode);
  const issue = safeGetAttr(sourceNode, 'issue');
  if (issue != null) {
    const base = bibliography ?? inheritedSource?.bibliography;
    if (base == null || (bibliography == null && safeGetInnerXMLWithout(sourceNode, ['identifiers'])?.trim())) {
      throw new Error('source/@issue kræver en struktureret kilde.');
    }
    const resolved = { ...base, issues: sourceIssues(sourceNode, issue) };
    return { source: formatSourceBibliography(resolved, poets), bibliography: resolved };
  }
  if (bibliography != null) {
    return { source: formatSourceBibliography(bibliography, poets), bibliography };
  }
  const legacyReference = safeGetInnerXMLWithout(sourceNode, ['identifiers'])?.trim();
  if (legacyReference != null && legacyReference.length > 0) {
    return { source: legacyReference };
  }
  return {
    source: inheritedSource?.source ?? null,
    ...(inheritedSource?.bibliography == null ? {} : { bibliography: inheritedSource.bibliography }),
  };
};
