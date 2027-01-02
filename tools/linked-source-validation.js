import { collectSourceDigitalUrl, resolveSourceDigitalUrlForText } from './build-static/source.js';
import { getChildByTagName, getChildrenByTagName, getElementsByTagNames, safeGetAttr } from './build-static/xml.js';

// Follow the same source selection as the text page, including source/@in.
export const sourceUrlLookup = work => {
  const head = getChildByTagName(work, 'workhead');
  const sources = new Map((getChildrenByTagName(head, 'source') ?? []).map(source => [
    safeGetAttr(source, 'id') ?? 'default',
    { digitalUrl: collectSourceDigitalUrl(source) },
  ]));
  return text => {
    const sourceNode = getChildByTagName(getChildByTagName(text, 'head'), 'source');
    if (sourceNode == null) return null;
    return resolveSourceDigitalUrlForText({
      sourceNode,
      sourceForText: sources.get(safeGetAttr(sourceNode, 'in') ?? 'default'),
    });
  };
};

export const sourceKey = href => {
  if (href == null || URL.canParse(href) === false) return null;
  const url = new URL(href);
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  if (/^books\.google\.(?:[a-z]{2,3}|(?:co|com)\.[a-z]{2})$/u.test(url.hostname) &&
      /^\/books\/?$/u.test(url.pathname)) {
    const id = url.searchParams.get('id');
    if (id != null && id.length > 0) return 'google-books:' + id;
  }
  if (/\.pdf$/iu.test(url.pathname)) url.hash = '';
  return url.href;
};

export const collectLinkedSourceIssues = (filename, document, textSources) => {
  const issues = [];
  for (const note of getElementsByTagNames(document, ['note', 'footnote'])) {
    const links = getElementsByTagNames(note, ['a', 'xref']);
    const external = links.filter(link => link.hasAttribute('href'));
    if (external.length === 0) continue;
    const ids = links.filter(link => link.hasAttribute('poem'))
      .map(link => link.getAttribute('poem').split(',')[0]);
    for (const link of external) {
      const href = link.getAttribute('href');
      const key = sourceKey(href);
      if (key == null) continue;
      const matches = ids.filter(id => sourceKey(textSources.get(id)) === key);
      if (matches.length === 0) continue;
      let owner = note.parentNode;
      while (owner != null && owner.hasAttribute?.('id') !== true) owner = owner.parentNode;
      issues.push(
        `${filename}#${owner?.getAttribute('id') ?? 'work'}: ${href} gentager kilden til ${matches.join(', ')}.`,
      );
    }
  }
  return issues;
};
