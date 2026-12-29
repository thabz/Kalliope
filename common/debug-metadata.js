import { searchPath } from './client.js';
import { textPath } from './paths.js';

export function debugLinks({ kind, poet, work, text, keyword, country, query, resultPage, keywordFilters, picture }, parent) {
  const author = work?.poet_id ?? poet?.id;
  const base = '/api/' + author;
  switch (kind) {
    case 'picture': {
      const links = parent == null ? {} : debugLinks(parent);
      const owner = /^\/images\/([\w-]+)\//.exec(picture.src)?.[1];
      if (owner == null) return { json: links.json };
      let file;
      if (picture.artist != null || picture.id != null || owner === 'kunst') {
        file = owner === 'kunst' ? 'content/artwork.xml' : 'fdirs/' + owner + '/artwork.xml';
      } else if (parent?.kind === 'bio' || parent?.poet?.id !== owner) {
        file = 'fdirs/' + owner + '/portraits.xml';
      } else {
        return { xml: links.xml, file: links.file, json: links.json };
      }
      return { file, xml: '/debug-picture/' + file, json: links.json };
    }
    case 'work':
    case 'text':
      return {
        xml: base + '/' + work.id + '.xml',
        file: 'fdirs/' + author + '/' + work.id + '.xml',
        json: text == null ? base + '/' + work.id + '-toc.json' : textPath(text.id).slice(6),
      };
    case 'bio':
    case 'works':
      return {
        xml: base + '/info.xml',
        file: 'fdirs/' + author + '/info.xml',
        json: base + '/' + kind + '.json',
        lines: kind === 'works' ? base + '/texts.json' : null,
      };
    case 'keyword':
      return {
        xml: '/api/keywords/' + keyword.id + '.xml',
        file: 'content/keywords/' + keyword.id + '.xml',
        json: '/api/keywords/' + keyword.id + '.json',
      };
    case 'search':
      return { json: searchPath(author ?? '', country, query, resultPage, keywordFilters.map(k => k.id)) };
    default:
      return {};
  }
}

export function workCounts(works, lines) {
  const count = key => {
    const groups = new Map();
    for (const work of works) {
      const value = work[key] ?? 'ukendt';
      groups.set(value, (groups.get(value) ?? 0) + 1);
    }
    return Object.fromEntries(groups);
  };
  return {
    texts: lines == null ? null : new Set(lines.map(line => line.id)).size,
    type: count('type'),
    status: count('status'),
  };
}

const attrs = node => Array.from(node.attributes, a => a.name + '="' + a.value + '"').join(' ');
const describe = node => [node.nodeName, attrs(node), node.textContent.trim().replace(/\s+/g, ' ')]
  .filter(s => s.length > 0).join(' ');

export function debugData(props, doc, lines) {
  const { kind, text, work, poet, keyword, picture, response } = props;
  const root = doc?.documentElement;
  const groups = {};
  const ids = [];
  let summary = [];
  let raw = root;
  let warning;
  if (kind === 'work' || kind === 'text') {
    const node = text == null ? root :
      doc?.getElementById(text.id) ?? doc?.getElementById(text.canonical_id ?? text.id);
    const head = Array.from(node?.children ?? []).find(n => n.nodeName === (text == null ? 'workhead' : 'head'));
    raw = head;
    if (doc != null && head == null) warning = 'Mangler ' + (text == null ? 'workhead' : 'tekst eller head');
    const fields = Array.from(head?.children ?? []);
    const children = name => fields.filter(f => f.nodeName === name).flatMap(f => Array.from(f.children));
    const places = children('places');
    const dates = children('dates').map(describe);
    ids.push(text?.id, work.id, work.poet_id ?? poet.id, ...places.map(p => p.getAttribute('ref')));
    if (root != null && root.id !== work.id) warning = 'Værk-id afviger fra XML';
    if (node != null) groups[node.nodeName] = attrs(node);
    if (head != null) {
      groups[head.nodeName] = [attrs(head), ...fields.filter(f =>
        !['places', 'dates', 'proofreadings'].includes(f.nodeName)).map(describe)].filter(s => s.length > 0);
      groups.dates = dates;
      groups.places = places.map(describe);
      groups.proofreadings = children('proofreadings').map(describe);
    }
    summary = text == null ?
      [work.year, work.type, work.status, doc == null ? null : doc.querySelectorAll('text').length + ' tekster'] :
      [...dates, head == null ? null : 'places: ' + places.length, text.content_lang];
  } else if (kind === 'bio') {
    ids.push(poet.id);
    summary = [poet.period?.born?.date, poet.period?.dead?.date, poet.country, poet.lang];
    groups.name = poet.name;
    groups.identifiers = props.identifiers;
    groups['kb-creator'] = Array.from(doc?.querySelectorAll('kb-creator') ?? [], n => n.textContent);
    groups.biografier = props.biographies.length;
    groups.status = props.biographies.length > 0 ? 'Med biografi' : 'Ingen synlig biografi';
    if (root != null && root.id !== poet.id) warning = 'Person-id afviger fra XML';
    groups.portrætter = (props.portraits ?? []).map(p => ({ src: p.src, year: p.year, primary: p.primary, identifiers: p.identifiers }));
  } else if (kind === 'works') {
    ids.push(poet.id);
    const counts = workCounts(props.works, lines);
    summary = [props.works.length + ' værker', counts.texts == null ? null : counts.texts + ' indekserede tekster'];
    groups.type = counts.type;
    groups.status = counts.status;
  } else if (kind === 'keyword') {
    ids.push(keyword.id, ...(keyword.categories ?? []).map(c => c.id), ...(keyword.related ?? []).map(r => r.id));
    summary = [...(keyword.categories ?? []).map(c => c.title), keyword.danish_text_count + ' danske tekster'];
    groups.aliaser = keyword.aliases;
    groups.relationer = keyword.related;
    groups.kilder = Array.from(doc?.querySelectorAll('head > source') ?? [], describe);
    if (root != null && root.id !== keyword.id) warning = 'Nøgleords-id afviger fra XML';
    groups.identifiers = keyword.identifiers;
    raw = root?.querySelector('head');
  } else if (kind === 'picture') {
    const name = picture.src.split('/').pop();
    raw = Array.from(doc?.querySelectorAll('picture') ?? []).find(n =>
      n.getAttribute('src') === name || n.getAttribute('src') === picture.src ||
      (n.id.length > 0 && n.id + '.jpg' === name));
    const comments = Array.from(raw?.childNodes ?? [])
      .filter(n => n.nodeType === 8).map(n => n.textContent.trim());
    ids.push(picture.id ?? (raw?.id?.length > 0 ? raw.id : name), picture.artist?.id, picture.museum?.id);
    summary = [picture.artist?.name?.fullname ?? picture.artist?.name?.lastname, picture.year];
    groups.billede = { src: picture.src, size: picture.size, museum: picture.museum?.name,
      kilde: picture.remoteUrl, identifiers: picture.identifiers };
    groups['XML-kommentarer og licens'] = comments.length > 0 ? comments : 'Ikke oplyst i billedets kommentarer';
    if (picture.size == null) warning = 'Mangler billedmål';
  } else if (kind === 'search') {
    ids.push(poet?.id, ...props.keywordFilters.map(k => k.id));
    summary = [props.query, props.totalHits == null ? null : props.totalHits + ' resultater',
      response?.took == null ? null : response.took + ' ms (Elasticsearch)'];
    groups.filtre = { country: props.country, poet: poet?.id, keywords: props.keywordFilters, page: props.resultPage };
    groups.Elasticsearch = response?.query;
    if (props.error != null) warning = 'Søgningen fejlede';
  }
  return { ids: [...new Set(ids.filter(id => id != null))], summary, groups, raw, warning };
}
