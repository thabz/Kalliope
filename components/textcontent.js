import { CastList, CastGroup } from './cast-list.js';
import Link from 'next/link';
import SourceIcon from './source-icon.js';
import { createElement, useContext } from 'react';
import CommonData from '../common/commondata.js';
import LangContext from '../common/LangContext.js';
import { Footnote } from './footnotes.js';
import * as Links from './links.js';
import { DOMParser } from '@xmldom/xmldom';

// Split at verse boundaries while reopening inline markup on each line.
const citationLines = node => {
  const splitNode = child => {
    if (child.nodeType === 3) {
      return child.textContent.split(/\r?\n/).map(text => [child.ownerDocument.createTextNode(text)]);
    }
    if (child.nodeName === 'br') {
      return [[], []];
    }
    if (child.childNodes.length === 0 || ['note', 'footnote'].includes(child.nodeName)) {
      return [[child.cloneNode(true)]];
    }
    return splitChildren(child).map(line => {
      const wrapper = child.cloneNode(false);
      line.forEach(part => wrapper.appendChild(part));
      return [wrapper];
    });
  };
  const splitChildren = parent => {
    const lines = [[]];
    Array.from(parent.childNodes).forEach(child => {
      const parts = splitNode(child);
      lines.at(-1).push(...parts[0]);
      lines.push(...parts.slice(1));
    });
    return lines;
  };
  const lines = splitChildren(node);
  // Newlines immediately inside the poetry tags are XML formatting.
  const blank = line => line.every(part => part.nodeType === 3 && part.textContent.trim() === '');
  if (node.firstChild?.nodeType === 3 && /^\r?\n/.test(node.firstChild.textContent) && blank(lines[0])) lines.shift();
  if (node.lastChild?.nodeType === 3 && /\r?\n$/.test(node.lastChild.textContent) && blank(lines.at(-1))) lines.pop();
  return lines.map(line => {
    const fragment = node.ownerDocument.createDocumentFragment();
    line.forEach(part => fragment.appendChild(part));
    return fragment;
  });
};

// Render xml
const renderXmlString = (inputString) => {
  const lang = useContext(LangContext);

  const handle_metrik = (s) => {
    // Disse metrik symboler ligger i Unicode 23Dx
    // http://www.unicode.org/charts/PDF/U2300.pdf
    const unicode = s
      .replace(/_u/g, '\u23D3')
      .replace(/_/g, '\u00A0')
      .replace(/uu/g, '\u23D6')
      .replace(/u/g, '\u23D1')
      .replace(/-/g, '\u23BC');
    const parts = unicode.split(/ */).map((x, i) => (
      <span
        key={i}
        style={{
          display: 'inline-block',
          width: '1em',
          marginRight: '0.3em',
        }}>
        {x}
      </span>
    ));
    return (
      <span key={keySeq++} style={{ fontSize: '1.1em' }}>
        {parts}
      </span>
    );
  };

  const handle_hash_link_click = (event, href) => {
    if (typeof window === 'undefined' || href.indexOf('#') === -1) {
      return;
    }
    event.preventDefault();

    const target = new URL(href, window.location.href);
    if (
      target.pathname === window.location.pathname &&
      target.search === window.location.search
    ) {
      window.location.hash = target.hash;
      window.location.reload();
    } else {
      window.location.href = target.toString();
    }
  };

  const handle_link = (href, children) => {
    const key = keySeq++;
    if (href.indexOf('#') > -1) {
      return (
        <a
          key={key}
          href={href}
          onClick={(e) => handle_hash_link_click(e, href)}>
          {children}
        </a>
      );
    }
    return (
      <Link key={key} href={href}>
        {children}
      </Link>
    );
  };

  const handle_a = (node) => {
    if (node.hasAttribute('person')) {
      const poetId = node.getAttribute('person');
      return handle_link(
        Links.poetURL(lang, poetId),
        handle_nodes(node.childNodes)
      );
    } else if (node.hasAttribute('poet')) {
      const poetId = node.getAttribute('poet');
      return handle_link(
        Links.poetURL(lang, poetId),
        handle_nodes(node.childNodes)
      );
    } else if (node.hasAttribute('poem')) {
      const textId = node.getAttribute('poem');
      const target = node.getAttribute('target-verses') ?? node.getAttribute('verses');
      return handle_link(
        Links.textURL(lang, textId, target),
        handle_nodes(node.childNodes)
      );
    } else if (node.hasAttribute('text')) {
      const textId = node.getAttribute('text');
      return handle_link(
        Links.textURL(lang, textId),
        handle_nodes(node.childNodes)
      );
    } else if (node.hasAttribute('keyword')) {
      const keywordId = node.getAttribute('keyword');
      return handle_link(
        Links.keywordURL(lang, keywordId),
        handle_nodes(node.childNodes)
      );
    } else if (node.hasAttribute('dict')) {
      const keywordId = node.getAttribute('dict');
      return handle_link(
        Links.dictionaryURL(lang, keywordId),
        handle_nodes(node.childNodes)
      );
    } else if (node.hasAttribute('work')) {
      const parts = node.getAttribute('work').split('/');
      const poetId = parts[0];
      const workId = parts[1];
      return handle_link(
        Links.workURL(lang, poetId, workId),
        handle_nodes(node.childNodes)
      );
    } else if (node.hasAttribute('href')) {
      const href = node.getAttribute('href');
      if (/^(?:https?:)?\/\//iu.test(href) && node.textContent.trim() === '↬') {
        return <SourceIcon key={keySeq++} href={href} lang={lang} />;
      }
      return handle_link(href, handle_nodes(node.childNodes));
    } else if (node.hasAttribute('bible')) {
      const bibleId = node.getAttribute('bible');
      return handle_link(
        Links.bibleURL(lang, bibleId),
        handle_nodes(node.childNodes)
      );
    } else {
      return <code key={keySeq++}>{node.toString()}</code>;
    }
  };

  const handle_node = (node) => {
    switch (node.nodeName) {
      case 'front':
        return <div key={keySeq++} className="text-front">{handle_nodes(node.childNodes)}</div>;
      case 'castList':
        return <CastList key={keySeq++} node={node} renderNode={handle_node} />;
      case 'castGroup':
        return <CastGroup key={keySeq++} node={node} renderNode={handle_node} />;
      case 'castItem':
        return <div key={keySeq++} className="cast-item">{handle_nodes(node.childNodes)}</div>;
      case 'role':
        return <span key={keySeq++} className="cast-role">{handle_nodes(node.childNodes)}</span>;
      case 'roleDesc':
        return <span key={keySeq++} className="cast-role-desc">{handle_nodes(node.childNodes)}</span>;
      case 'set':
        return <div key={keySeq++} className={`cast-setting${node.getAttribute('rend')?.split(/\s+/).includes('center') === true ? ' cast-setting--center' : ''}`}>{handle_nodes(node.childNodes)}</div>;
      case 'head':
        return <div key={keySeq++} className="cast-group__head">{handle_nodes(node.childNodes)}</div>;
      case 'br':
        return <br key={keySeq++} />;
      case '#text':
        return replaceHyphens(node.textContent);
      case '#comment':
        return null;
      case 'pb':
        return null;
      case 'i':
        return (
          <i key={keySeq++} lang={node.getAttribute('lang') || undefined}>
            {handle_nodes(node.childNodes)}
          </i>
        );
      case 'span':
        return (
          <span key={keySeq++} id={node.hasAttribute('id') ? node.getAttribute('id') : undefined} lang={node.getAttribute('lang') || undefined}>
            {handle_nodes(node.childNodes)}
          </span>
        );
      case 'b':
        return <b key={keySeq++}>{handle_nodes(node.childNodes)}</b>;
      case 'u':
        return <u key={keySeq++}>{handle_nodes(node.childNodes)}</u>;
      case 'p': {
        const hangingIndent = node.getAttribute('hanging-indent');
        const firstLineIndent = node.getAttribute('first-line-indent');
        const style = hangingIndent != null && /^[1-9][0-9]?ch$/.test(hangingIndent)
          ? {
            margin: 0,
            paddingInlineStart: hangingIndent,
            textIndent: firstLineIndent != null && /^[1-9][0-9]?ch$/.test(firstLineIndent)
              ? firstLineIndent
              : `-${hangingIndent}`,
          }
          : undefined;
        return <p key={keySeq++} style={style}>{handle_nodes(node.childNodes)}</p>;
      }
      case 'sup':
        return <sup key={keySeq++}>{handle_nodes(node.childNodes)}</sup>;
      case 'sub':
        return <sub key={keySeq++}>{handle_nodes(node.childNodes)}</sub>;
      case 'strike':
        return <strike key={keySeq++}>{handle_nodes(node.childNodes)}</strike>;
      case 'year':
      case 'wrap':
      case 'content':
      case 'nonum':
      case 'resetnum':
        return handle_nodes(node.childNodes);
      case 'asterism': {
        const variant = node.getAttribute('variant');
        if (variant == null || variant === '') return <span key={keySeq++}>⁂</span>;
        return (
          <span key={keySeq++} className={`asterism ${variant}`} aria-label="⁂">
            *<span>*</span>*
          </span>
        );
      }
      case 'block-center':
        return (
          <center key={keySeq++} style={{ display: 'block', width: '100%' }}>
            {handle_nodes(node.childNodes)}
          </center>
        );
      case 'center':
        // <center> er et block element og for at undgå dobbelt
        // linjeskift efter (vi laver jo \n til <br/>) renderer
        // vi som inline-block.
        return (
          <center
            key={keySeq++}
            style={{ display: 'inline-block', width: '100%' }}>
            {handle_nodes(node.childNodes)}
          </center>
        );
      case 'poetry': {
        const inNote = ['note', 'footnote'].includes(node.parentNode?.nodeName);
        return (
          <div key={keySeq++} lang={node.hasAttribute('lang') ? node.getAttribute('lang') : undefined}
            style={{
              whiteSpace: 'pre-wrap',
              marginInlineStart: inNote === true ? '1.5em' : undefined,
              marginBlockStart: inNote === true ? '0.25em' : undefined,
            }}>
            {inNote === true ? citationLines(node).map((line, index) => (
              <div key={index} className="note-verse-line"
                style={{ marginInlineStart: '3em', textIndent: '-3em' }}>
                {line.textContent.trim() === '' ? <br /> : handle_nodes(line.childNodes)}
              </div>
            )) : handle_nodes(node.childNodes)}
          </div>
        );
      }
      case 'epigraph':
        return (
          <div
            key={keySeq++}
            className="blockquote small"
            lang={node.hasAttribute('lang') ? node.getAttribute('lang') : undefined}
            style={{ maxWidth: node.hasAttribute('max-width') ? node.getAttribute('max-width') : '70%' }}>
            {handle_nodes(node.childNodes)}
          </div>
        );
      case 'blockquote':
        const left = node.hasAttribute('left')
          ? node.getAttribute('left')
          : '4ch';
        const right = node.hasAttribute('right')
          ? node.getAttribute('right')
          : '0';
        return (
          <blockquote
            key={keySeq++}
            style={{
              display: 'block',
              position: 'relative',
              margin: `0.25lh ${right} 0.25lh ${left}`,
              fontSize: '0.9em',
              textIndent: 0,
            }}>
            {handle_nodes(node.childNodes)}
          </blockquote>
        );
      case 'colored':
        const color = node.getAttribute('color') || 'solid';
        return (
          <span key={keySeq++} style={{ color: color }}>
            {handle_nodes(node.childNodes)}
          </span>
        );
      case 's':
      case 'small':
        return (
          <small
            key={keySeq++}
            style={{
              display: 'inline',
              fontSize: '1.0rem',
              lineHeight: '1.1rem', // Virker ikke i en inline block
            }}>
            {handle_nodes(node.childNodes)}
          </small>
        );
      case 'biblio':
        return (
          <span key={keySeq++} style={{ color: CommonData.lightTextColor }}>
            [{handle_nodes(node.childNodes)}]
          </span>
        );
      case 'right':
        return (
          <span
            key={keySeq++}
            style={{
              display: 'inline-block',
              width: '100%',
              textAlign: 'right',
            }}>
            {handle_nodes(node.childNodes)}
          </span>
        );
      case 'versenum': // Linjer med kun tal eller romertal.
        return (
          <span
            key={keySeq++}
            style={{
              display: 'inline',
              color: CommonData.lightTextColor,
              pageBreakAfter: 'avoid', // Not working.
            }}>
            {handle_nodes(node.childNodes)}
          </span>
        );
      case 'w':
        // Render spatieret tekst som kursiv.
        return <i key={keySeq++}>{handle_nodes(node.childNodes)}</i>;
      //        return (
      //          <span key={keySeq++} style={{ letterSpacing: '0.1em' }}>
      //            {handle_nodes(node.childNodes)}
      //          </span>
      //        );
      case 'metrik':
        return handle_metrik(node.textContent);
      case 'margin':
        return (
          <span className="margin-anchor" key={keySeq++}>
            <span className="margin-note" role="note">
              {handle_nodes(node.childNodes)}
            </span>
          </span>
        );
      case 'hr':
        const double = node.getAttribute('class') || 'solid';
        const width = Math.min(node.getAttribute('width') * 10, 100);
        const borderTop =
          double === 'double' ? '3px double black' : '1px solid black';
        return (
          <hr
            key={keySeq++}
            style={{
              border: 0,
              borderTop,
              color: 'black',
              width: `${width}%`,
            }}
          />
        );
      case 'table':
      case 'thead':
      case 'tbody':
      case 'tr':
      case 'th':
      case 'td': {
        const properties = { key: keySeq++ };
        if (['th', 'td'].includes(node.nodeName)) {
          for (const [attribute, property] of [['colspan', 'colSpan'], ['rowspan', 'rowSpan']]) {
            const value = node.getAttribute(attribute);
            if (/^[1-9]\d*$/.test(value ?? '')) properties[property] = Number(value);
          }
          if (node.nodeName === 'th' && ['row', 'col'].includes(node.getAttribute('scope'))) {
            properties.scope = node.getAttribute('scope');
          }
        }
        return createElement(node.nodeName, properties, handle_nodes(node.childNodes));
      }
      case 'column':
        return (
          <div style={{ textAlign: 'left' }} key={keySeq++}>
            {handle_nodes(node.childNodes)}
          </div>
        );
      case 'two-columns':
        const styles = {
          display: 'flex',
        };
        return (
          <div className="text-two-columns" style={styles} key={keySeq++}>
            {handle_nodes(node.childNodes)}
          </div>
        );
      case 'img': {
        const width = node.getAttribute('width');
        const src = node.getAttribute('src');
        const alt = node.getAttribute('alt');
        if (width == null || alt == null) {
          //console.log(`Der mangler alt-attribut på inline img.`);
        }
        const style = {
          width: width,
          pageBreakInside: 'avoid',
          maxWidth: '100%',
        };
        return <img key={keySeq++} src={src} style={style} alt={alt} />;
      }
      case 'footnote':
      case 'note': {
        const note = node.cloneNode(true);
        const first = note.firstChild;
        const editorial = node.getAttribute('editorial') === 'true';
        const author = node.hasAttribute('author_name') ? {
          name: node.getAttribute('author_name'),
          label: node.getAttribute('author_label'),
        } : null;
        const authorMarker = author == null && editorial === false && first?.nodeType === 3
          ? first.textContent.match(/^\s*(\*+(?:\))?)\s*/)?.[1] ?? null
          : null;
        if (authorMarker != null) {
          first.textContent = first.textContent.replace(/^\s*\*+(?:\))?\s*/, '');
        }
        const noteContent = handle_nodes(note.childNodes);
        return <Footnote key={keySeq++} text={noteContent} authorMarker={authorMarker} author={author} editorial={editorial} />;
      }
      case 'sc':
        return (
          <span key={keySeq++} className="small-caps">
            {handle_nodes(node.childNodes)}
          </span>
        );
      case 'a':
        return handle_a(node);
      default:
        //console.log(`Mærkeligt tag fundet ${node.toString()}`);
        return <code key={keySeq++}>{node.toString()}</code>;
    }
  };

  const handle_nodes = (nodes) => {
    let collected = [];
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes.item(i);
      let renderedNode = handle_node(node);
      collected.push(renderedNode);
    }
    return collected;
  };

  const frag = new DOMParser().parseFromString(
    '<content>' + inputString + '</content>',
    'text/xml'
  );
  return handle_nodes(frag.childNodes);
};
export { renderXmlString };

// Fiks bindestreger mellem årstal, sidetal osv.
const replaceHyphens = (s) => {
  return s.replace(/(\d)-(\d)/g, '$1–$2'); // Hyphen/minus (U+002D) to en-dash (U+2013)
};

const TextInline = (props) => {
  const { contentHtml } = props;
  if (contentHtml == null) {
    return null;
  }
  const rendered = contentHtml.map((l, i) => renderXmlString(l[0]));

  return <div style={{ display: 'inline' }}>{rendered}</div>;
};
export { TextInline };

let keySeq = 1;

const TextContent = (props) => {
  const lang = useContext(LangContext);

  const {
    contentHtml,
    contentLang,
    style,
    keyPrefix = 'linje-',
    className = 'block',
    options = {},
    type = 'prose',
  } = props;

  if (contentHtml == null) {
    return null;
  }
  if (!(contentHtml instanceof Array)) {
    return (
      <div key={keyPrefix + 'failed'}>
        <pre>{JSON.stringify(contentHtml)}</pre>
      </div>
    );
  }

  const showNums =
    contentHtml.find((l) => {
      const lineOptions = l.length > 1 ? l[1] : {};
      return lineOptions.displayNum != null || lineOptions.margin != null;
    }) != null;
  const hasRightMargin = type === 'poetry' &&
    contentHtml.some(line => line[1]?.rightMargin != null);
  const verseLineCount = contentHtml.filter((l) => {
    const lineOptions = l.length > 1 ? l[1] : {};
    return lineOptions.num != null;
  }).length;
  const indentShortPoem =
    type === 'poetry' &&
    showNums === false &&
    verseLineCount > 0 &&
    verseLineCount < 5;

  if (options.highlight != null) {
    const highlight = options.highlight;
    const lastLineNum = contentHtml
      .map((l) => {
        const lineOptions = l.length > 1 ? l[1] : {};
        const lineNum =
          lineOptions.num != null ? parseInt(lineOptions.num) : null;
        return lineNum != null ? lineNum : -1;
      })
      .reduce((maxLineNum, lineNum) => {
        return Math.max(lineNum, maxLineNum);
      }, -1);
    // Bound the values
    highlight.from = Math.max(1, highlight.from);
    highlight.to = Math.min(lastLineNum, highlight.to);
  }

  let isHighlighting = false;
  const lines = contentHtml.map((l, i) => {
    const lineOptions = l.length > 1 ? l[1] : {};
    const lineNum = lineOptions.num != null ? parseInt(lineOptions.num) : null;
    let className = '';
    let anchor = null;
    let rendered = null;
    if (options.highlight != null) {
      if (lineNum != null && lineNum === options.highlight.from) {
        isHighlighting = true;
        className += ' highlighted-line first-highlighted-line';
      }
      if (lineNum != null && lineNum === options.highlight.to) {
        isHighlighting = false;
        className += ' highlighted-line last-highlighted-line';
      }
      if (isHighlighting) {
        className += ' highlighted-line';
      }
      if (lineNum === options.highlight.from - 4) {
        anchor = <a id="h" name="h" />;
      }
    }

    if (
      lineOptions.html === true ||
      /&(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-f]+);/iu.test(l[0]) === true
    ) {
      rendered = renderXmlString(l[0], lang);
    } else {
      rendered = replaceHyphens(l[0]);
      if (rendered.trim().length === 0) {
        const besideRule = contentHtml[i - 1]?.[1]?.hr === true ||
          contentHtml[i + 1]?.[1]?.hr === true;
        if (type === 'prose' && besideRule === false) {
          className += ' half-height-blank';
        }
        rendered = <br />;
      }
    }
    const rightMargin = lineOptions.rightMargin != null ? (
      <span className="poem-right-margin-text" role="note">
        {renderXmlString(lineOptions.rightMargin, lang)}
      </span>
    ) : null;
    if (hasRightMargin === true) {
      className += ' line-with-right-margin';
    }
    let lineInnerClass = '';
    if (lineOptions.center) {
      lineInnerClass += ' centered-text';
    }
    if (lineOptions.right) {
      lineInnerClass += ' right-aligned-text';
    }

    if (lineOptions.margin) {
      className += ' with-margin-text';
    }
    if (showNums) {
      className += ' line-with-num';
    } else if (indentShortPoem === true) {
      className += ' short-poem-line';
    }

    if ((type === 'poetry' || type === 'epigraph') && !lineOptions.wrap && !lineOptions.hr) {
      // The verse hanging indent would also indent every line after a motto's <br/>.
      if (type === 'poetry') {
        lineInnerClass += ' inner-poem-line';
      }
      className += ' poem-line';
      return (
        <div
          className={className}
          data-num={lineOptions.displayNum}
          key={keyPrefix + i}>
          {anchor}
          {lineOptions.margin != null && (
            <span className="poem-margin-text">
              {renderXmlString(lineOptions.margin)}
            </span>
          )}
          <div className={lineInnerClass}>{rendered}</div>
          {rightMargin}
        </div>
      );
    } else if (lineOptions.hr) {
      className += ' poem-line poem-hr';
      if (contentHtml[i - 1]?.[0] === '' && contentHtml[i + 1]?.[0] === '') {
        className += ' spaced-rule';
      }
      return (
        <div className={className} key={keyPrefix + i}>
          {rendered}
        </div>
      );
    } else {
      // Prose
      className += ' prose-paragraph';
      lineInnerClass += ' inner-prose-line';
      if (lineOptions.right) {
        className += ' right-aligned-prose-text';
      }
      if (lineOptions.center) {
        className += ' centered-prose-text';
      }
      return (
        <div
          className={className}
          key={i + keyPrefix}
          data-num={lineOptions.displayNum}>
          {anchor}
          <div className={lineInnerClass}>{rendered}</div>
          {rightMargin}
        </div>
      );
    }
  });

  let epigraphClassName = '';
  const centeredProseClassName = type === 'prose' &&
    contentHtml.some(line => line[1]?.center === true)
    ? 'centered-prose-block' : null;
  if (type === 'epigraph') {
    epigraphClassName = 'blockquote';
  }

  const chineseLayout = options.writingMode === 'horizontal-tb' ? 'horizontal-chinese' : 'vertical-chinese';
  let smallClassName = '';
  if (type === 'epigraph' || options.fontSize === 'small') {
    smallClassName = ' small';
  }

  return (
    <div
      style={style}
      className={[className, smallClassName, epigraphClassName, centeredProseClassName,
        type === 'poetry' && contentLang === 'zh' ? chineseLayout : null]
        .filter((a) => a != null)
        .join(' ')}
      lang={contentLang}
      key={keyPrefix + 'outer'}>
      {/*
        <pre>
          {contentLang || 'Mangler content_lang'}
        </pre>
        */}
      {lines}
      <style jsx>{`
        :global(.line-with-num::before) {
          content: attr(data-num);
          color: ${CommonData.lightTextColor};
          margin-right: 1em;
          width: 1.5em;
          font-size: 0.8em;
          text-align: right;
          display: inline-block;
          margin-left: -2.5em;
          vertical-align: top;
          margin-top: 0.25em;
        }
        :global(.line-with-right-margin) {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(4.5em, 25%);
          column-gap: 1em;
          align-items: first baseline;
          position: relative;
        }
        :global(.line-with-right-margin::before),
        :global(.line-with-right-margin > .poem-margin-text) {
          position: absolute;
          left: 0;
        }
        :global(.line-with-right-margin > a) {
          position: absolute;
        }
        :global(.line-with-right-margin > .inner-prose-line) {
          min-width: 0;
          overflow-wrap: anywhere;
        }
        :global(.line-with-right-margin > .inner-poem-line),
        :global(.line-with-right-margin > .inner-prose-line) {
          grid-column: 1;
          grid-row: 1;
        }
        :global(.line-with-right-margin > .inner-poem-line) {
          min-width: 0;
          width: auto;
          margin-left: 0;
          padding-left: min(2em, 10%);
          text-indent: calc(-1 * min(2em, 10%));
          overflow-wrap: anywhere;
        }
        :global(.poem-right-margin-text) {
          grid-column: 2;
          grid-row: 1;
          font-size: 0.8em;
          overflow-wrap: anywhere;
          white-space: normal;
          text-indent: 0;
        }
        :global(.poem-line.with-margin-text::before) {
          display: none;
        }
        :global(.poem-margin-text) {
          color: black;
          margin-right: 1em;
          width: 3.5em;
          white-space: nowrap;
          font-size: 1em;
          text-align: right;
          display: inline-block;
          margin-left: -4.5em;
          vertical-align: top;
          margin-top: 0;
        }
        :global(.line-with-num),
        :global(.short-poem-line) {
          margin-left: 1.5em;
        }
        :global(.prose-paragraph) {
          position: relative;
          hyphens: auto;
        }
        :global(.prose-paragraph .margin-note) {
          position: absolute;
          left: calc(100% + 1.25rem);
          top: auto;
          width: 10rem;
          color: black;
          font-size: 0.9em;
          line-height: 1.2;
          text-align: left;
          hyphens: none;
        }
        :global(.block.small) {
          font-size: 1rem;
          line-height: 1.45rem;
        }
        :global(.block.small .line-with-num::before) {
          margin-top: 0;
          font-size: 0.8rem;
        }
        :global(.block) {
          display: inline-block;
        }
        :global(.block.centered-prose-block) {
          display: block;
          width: 100%;
        }
        :global(.highlighted-line) {
          background-color: rgb(253, 246, 227);
          margin-left: 1em;
          padding-left: 0.5em;
          margin-right: -0.5em;
          padding-right: 0.5em;
          margin-top: -0.08em;
          padding-top: 0.08em;
          margin-bottom: -0.08em;
          padding-bottom: 0.08em;
          border-left: 1px solid rgb(238, 232, 213);
          border-right: 1px solid rgb(238, 232, 213);
        }
        :global(.first-highlighted-line) {
          border-top: 1px solid rgb(238, 232, 213);
        }
        :global(.poem-hr) {
          line-height: 4px !important;
          padding-bottom: 3px;
          margin-left: 0 !important;
        }
        :global(.poem-hr.spaced-rule) {
          padding-bottom: 0;
        }
        :global(.poem-hr.spaced-rule::before) {
          display: none;
        }
        :global(.poem-hr.spaced-rule hr) {
          margin-block: 0;
        }
        :global(.last-highlighted-line) {
          border-bottom: 1px solid rgb(238, 232, 213);
        }
        :global(.inner-poem-line) {
          display: inline-block;
          width: calc(100%-7em);
          margin-left: 7em;
          text-indent: -7em;
        }
        :global(.horizontal-chinese .inner-poem-line) {
          margin-left: 0;
          text-indent: 0;
          max-width: 100%;
          word-break: keep-all;
          overflow-wrap: anywhere;
        }
        :global(.block.vertical-chinese) {
          writing-mode: vertical-rl;
          text-orientation: upright;
          line-height: 1.1;
          max-width: 100%;
          overflow-x: auto;
        }
        :global(.vertical-chinese .poem-line) {
          margin-left: 0;
          margin-inline-start: 1.5em;
          white-space: nowrap;
        }
        :global(.vertical-chinese .inner-poem-line) {
          width: auto;
          margin-left: 0;
          text-indent: 0;
        }
        :global(.vertical-chinese .line-with-num::before) {
          margin: 0;
          margin-inline-start: -1.875em;
          inline-size: 1.875em;
          block-size: auto;
          text-orientation: mixed;
        }
        :global(.inner-prose-line) {
          display: inline-block;
          width: calc(100%);
        }
        :global(.right-aligned-text) {
          text-align: right;
          width: 100%;
          text-indent: 0;
          margin-left: 0;
        }
        :global(.asterism) {
          display: inline-flex;
          justify-content: space-between;
          width: 5em;
          vertical-align: middle;
        }
        :global(.asterism.raised > span) {
          transform: translateY(-0.3em);
        }
        :global(.asterism.lowered > span) {
          transform: translateY(0.3em);
        }
        :global(.centered-text) {
          text-align: center;
          width: 100%;
          text-indent: 0;
          margin-left: 0;
        }
        :global(.right-aligned-prose-text) {
          text-align: right;
        }
        :global(.centered-prose-text) {
          text-align: center;
        }
        :global(.half-height-blank) {
          line-height: 0.8;
        }
        :global(.text-two-columns) :global(div:first-child) {
          border-right: 1px solid black;
          padding-right: 10px;
        }
        :global(.text-two-columns) :global(div:last-child) {
          padding-left: 10px;
        }
        :global(.blockquote) {
          display: block;
          width: fit-content;
          max-width: ${options.maxWidth ?? '70%'};
          margin-inline-start: auto;
          margin-inline-end: 0;
        }
        @media (max-width: 760px) {
          :global(.prose-paragraph .margin-note) {
            position: static;
            display: block;
            width: auto;
            margin: 0.35rem 0;
            font-size: 0.9em;
            line-height: 1.2;
          }
        }
      `}</style>
    </div>
  );
};

export default TextContent;
