import { publicationIssues } from './periodical.js';
import { safeGetAttr } from './xml.js';

export const seriesMetadata = part => {
  const links = {};
  for (const direction of ['prev', 'next']) {
    const target = safeGetAttr(part, 'series-' + direction);
    if (target != null) {
      if (!/^\S+$/.test(target) || safeGetAttr(part, 'id') == null) {
        throw new Error(`series-${direction} kræver et tekst-id i begge ender.`);
      }
      links[direction] = target;
    }
  }
  return Object.keys(links).length > 0 ? { seriesLinks: links } : {};
};

export const buildSeries = texts => {
  const prev = new Map();
  const next = new Map();
  const members = new Set();
  const connect = (a, b) => {
    for (const id of [a, b]) {
      if (texts.get(id)?.type !== 'text') {
        throw new Error(`Ukendt tekst-id i serie ${a} → ${b}: ${id}`);
      }
      members.add(id);
    }
    if ((next.has(a) && next.get(a) !== b) || (prev.has(b) && prev.get(b) !== a)) {
      throw new Error(`Modstridende seriehenvisninger ved ${a} → ${b}`);
    }
    next.set(a, b);
    prev.set(b, a);
  };
  for (const [id, { seriesLinks }] of texts) {
    if (seriesLinks?.prev != null) connect(seriesLinks.prev, id);
    if (seriesLinks?.next != null) connect(id, seriesLinks.next);
  }

  const reference = id => {
    const text = texts.get(id);
    const issues = publicationIssues(text);
    return issues.length === 0
      ? { id, title: text.title }
      : { id, issue: issues.map(item => item.number).join(', ') };
  };
  const series = new Map();
  for (const first of members) {
    if (prev.has(first)) continue;
    const chain = [];
    for (let id = first; id != null; id = next.get(id)) chain.push(id);
    chain.forEach((id, index) => {
      series.set(id, {
        part: index + 1,
        total: chain.length,
        ...(prev.has(id) ? { prev: reference(prev.get(id)) } : {}),
        ...(next.has(id) ? { next: reference(next.get(id)) } : {}),
      });
    });
  }
  for (const id of members) {
    if (!series.has(id)) throw new Error(`Cirkel i serie ved ${id}`);
  }
  return series;
};
