import { getChildByTagName, safeGetText } from './xml.js';

const fullDate = new Intl.DateTimeFormat('da-DK', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});

// Older annual volumes put the number and publication date on a section.
export const sectionIssue = part => {
  for (let node = part.parentNode; node != null; node = node.parentNode) {
    if (node.nodeName !== 'section') continue;
    const head = getChildByTagName(node, 'head');
    const title = safeGetText(head, 'title');
    const number = title?.match(/^Nr\.\s*(\d+)(?:,|\s|$)/i)?.[1];
    if (number != null) {
      const date = safeGetText(getChildByTagName(head, 'dates'), 'published');
      return { sectionIssue: { number, date } };
    }
  }
  return {};
};

export const publicationIssues = meta =>
  meta.editionSource?.bibliography?.issues ?? (meta.sectionIssue == null ? [] : [meta.sectionIssue]);

export const periodicalReference = (meta, work) => {
  if (work.type !== 'periodical' && work.type !== 'newspaper') return null;
  const issues = publicationIssues(meta);
  if (issues.length === 0) return null;
  const title = work.parent?.linktitle ?? work.parent?.title ??
    meta.editionSource?.bibliography?.title ?? work.linktitle ?? work.title;
  const details = issues.map(({ number, date }) => {
    const dated = /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date));
    return dated ? `Nr. ${number}, ${fullDate.format(new Date(date))}` : `Nr. ${number}`;
  }).join(', ');
  return { title, details };
};
