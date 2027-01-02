import { htmlToXml } from '../libs/helpers.js';
import { getChildren, getChildrenByTagName, getChildByTagName, safeGetAttr, safeGetInnerXML } from './xml.js';

const contextHeading = text => {
  if (safeGetAttr(text, 'context-heading') !== 'true') return '';
  const head = getChildByTagName(text, 'head');
  const lines = [];
  for (const tag of ['title', 'subtitle']) {
    const field = getChildByTagName(head, tag);
    if (field == null) continue;
    const parts = getChildrenByTagName(field, 'line');
    const style = tag === 'title' ? 'b' : 'small';
    for (const part of parts.length > 0 ? parts : [field]) {
      const content = safeGetInnerXML(part).trim().replace(/\r?\n\s*/g, ' ');
      lines.push(`<nonum><center><${style}>${content}</${style}></center></nonum>\n`);
    }
    if (tag === 'subtitle') lines.push('\n');
  }
  return lines.join('');
};

// Front matter is kept as one XML fragment: splitting it into source lines
// would duplicate cast groups and detach their shared descriptions.
export const buildTextBlocks = (text, collected, context = {}) => {
  const blocks = (getChildren(text) ?? []).flatMap(node => {
    if (node.nodeName === 'front') return [node];
    if (node.nodeName === 'body') {
      return (getChildren(node) ?? []).filter(block =>
        ['poetry', 'prose', 'epigraph', 'castList', 'text', 'pb'].includes(block.nodeName));
    }
    return [];
  });
  let pageBreakPrefix = '';
  const withPageBreaks = xml => {
    const prefix = pageBreakPrefix;
    pageBreakPrefix = '';
    const leadingLines = /^(?:[ \t]*\r?\n|[ \t]*<!--[\s\S]*?-->[ \t]*(?:\r?\n|$))*/u;
    return xml.replace(leadingLines, leading => {
      if (prefix !== '' && xml.slice(leading.length).trim().length === 0) {
        throw new Error('A body page break must precede content.');
      }
      return leading + prefix;
    });
  };
  const result = blocks.flatMap(block => {
    if (block.nodeName === 'pb') {
      pageBreakPrefix += block.toString();
      return [];
    }
    if (block.nodeName === 'text') {
      const id = safeGetAttr(block, 'id');
      const poetry = getChildByTagName(getChildByTagName(block, 'body'), 'poetry');
      return [{
        type: 'poetry',
        ...(safeGetAttr(poetry, 'lang') != null ? { content_lang: safeGetAttr(poetry, 'lang') } : {}),
        anchor: id,
        lines: htmlToXml(withPageBreaks(contextHeading(block) + contextPoetry(safeGetInnerXML(poetry), block)),
          collected, true, { ...context, textId: id, blockType: 'poetry' }),
        options: {
          fontSize: safeGetAttr(block, 'context-font-size') ?? safeGetAttr(poetry, 'font-size'),
          maxWidth: null,
        },
      }];
    }
    const type = block.nodeName;
    const rawBlock = type === 'castList' ? block.toString() : safeGetInnerXML(block);
    return {
      type,
      ...(safeGetAttr(block, 'lang') != null ? { content_lang: safeGetAttr(block, 'lang') } : {}),
      lines: htmlToXml(withPageBreaks(rawBlock),
        collected, type === 'poetry', { ...context, blockType: type }),
      options: {
        ...(safeGetAttr(block, 'writing-mode') === 'horizontal-tb' ? { writingMode: 'horizontal-tb' } : {}),
        fontSize: safeGetAttr(block, 'font-size'),
        maxWidth: safeGetAttr(block, 'max-width'),
      },
    };
  });
  if (pageBreakPrefix !== '') {
    throw new Error('A body page break must precede a content block.');
  }
  return result;
};

// Presentation belonging to the surrounding drama never changes the shared verse.
export const contextPoetry = (xml, text) => {
  let lines = xml.replace(/^\n|\n$/g, '').split('\n');
  if (safeGetAttr(text, 'context-quotes') === 'stanzas') {
    lines = lines.map((line, index) => {
      if (line.trim().length === 0) return line;
      const first = index === 0 || lines[index - 1].trim().length === 0;
      const last = index === lines.length - 1 || lines[index + 1].trim().length === 0;
      return `${first === true ? '»' : ''}${line}${last === true ? '«' : ''}`;
    });
  }
  const indent = ' '.repeat(Number(safeGetAttr(text, 'context-indent') ?? 0));
  // Keep alignment tags at the start of the line so htmlToXml recognises them.
  const aligned = /^(?:<pb\b[^>]*\/>\s*)*(?:<nonum>)?<(?:right|center)>/;
  return lines.map(line => {
    if (line.trim().length === 0 || aligned.test(line)) return line;
    return indent + line;
  }).join('\n');
};
