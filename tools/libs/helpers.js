import { resizeImage } from './resize-image.js';
import { buildThumbnails } from './thumbnails.js';
import fs from 'fs';
import { DOMParser } from '@xmldom/xmldom';
import * as bible from './bible-abbr.js';
import sharp from 'sharp';
import { poetName } from '../build-static/formatting.js';

const envInt = (name, fallback) => {
  const value = parseInt(process.env[name], 10);
  return Number.isNaN(value) ? fallback : value;
};

sharp.cache({
  memory: Math.max(0, envInt('KALLIOPE_SHARP_CACHE_MEMORY', 64)),
  files: Math.max(0, envInt('KALLIOPE_SHARP_CACHE_FILES', 0)),
  items: Math.max(0, envInt('KALLIOPE_SHARP_CACHE_ITEMS', 0)),
});
sharp.concurrency(Math.max(1, envInt('KALLIOPE_SHARP_CONCURRENCY', 1)));

const safeMkdir = dirname => {
  try {
    fs.mkdirSync(dirname, { recursive: true });
  } catch (err) {
    if (err.code !== 'EEXIST') throw err;
  }
};

const fileExists = filename => {
  return fs.existsSync(filename);
};

const removeFile = filename => {
  if (fileExists(filename)) {
    fs.unlinkSync(filename);
  }
};

const fileModifiedTime = filename => {
  if (fileExists(filename)) {
    // Older node.js has no mtimeMs so we use mtime.getTime()
    return (
      fs.statSync(filename).mtimeMs || fs.statSync(filename).mtime.getTime()
    );
  } else {
    return null;
  }
};

const loadText = filename => {
  if (!fileExists(filename)) {
    return null;
  }
  return fs.readFileSync(filename, { encoding: 'UTF-8' });
};

const loadFile = filename => {
  if (!fileExists(filename)) {
    return null;
  }
  return fs.readFileSync(filename);
};

const loadJSON = filename => {
  const data = loadFile(filename);
  return data ? JSON.parse(data) : null;
};

const writeJSON = (filename, data) => {
  const json = JSON.stringify(data, null, 2);
  writeText(filename, json);
};

const writeText = (filename, text) => {
  if (fileExists(filename) && loadText(filename) === text) {
    return;
  }
  fs.writeFileSync(filename, text);
};

export const escapeXml = value => value.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const xmlEntityMap = {
  amp: '&',
  apos: "'",
  gt: '>',
  lt: '<',
  quot: '"',
};

const decodeXmlCharacterReferences = text =>
  text.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[A-Za-z][A-Za-z0-9]+);/g, (m, e) => {
    if (e.startsWith('#x')) {
      return String.fromCodePoint(parseInt(e.slice(2), 16));
    }
    if (e.startsWith('#')) {
      return String.fromCodePoint(parseInt(e.slice(1), 10));
    }
    if (xmlEntityMap[e] != null) {
      return xmlEntityMap[e];
    }
    throw new Error(`Unknown XML entity ${m}`);
  });

const replaceDashes = html => {
  if (html == null) {
    return null;
  }
  return decodeXmlCharacterReferences(
    html
      .replace(/ -&#160;/g, ' —&#160;')
      .replace(/ -\u00a0/g, ' —\u00a0')
      .replace(/ - /g, ' — ')
      .replace(/ -/g, ' —')
      .replace(/^- /gm, '— ')
      .replace(/>- /g, '>— ')
      .replace(/,,- /g, ',,— ')
      .replace(/,,/g, '„')
      .replace(/''/g, '”')
      .replace(/``/g, '“')
      .replace(/'/g, '’')
      .replace(/&#160;- /g, '&#160;— ')
      .replace(/\u00a0- /g, '\u00a0— ')
      .replace(/ -“/g, ' —“')
      .replace(/ -$/gm, ' —')
      .replace(/ -([\!;\?\.»«,:\n])/g, / —$1/)
      .replace(/ \. \. \./gm, '\u00a0.\u00a0.\u00a0.') // Undgå ombrydning af ". . ."
      .replace(/ —/g, '\u00a0—') // Undgå tankestreger som ombrydes til sin egen linje
  );
};

const balanceMultilineTags = html => {
  const openTags = [];
  return html.replace(/<(?:"[^"]*"|'[^']*'|[^'">])*>|\n/g, token => {
    if (token === '\n') {
      return openTags.map(tag => `</${tag.name}>`).reverse().join('') +
        '\n' + openTags.map(tag => tag.opening).join('');
    }
    const closing = /^<\/([A-Za-z][\w:-]*)\s*>$/.exec(token);
    if (closing != null) {
      if (openTags.at(-1)?.name === closing[1]) openTags.pop();
    } else if (!token.endsWith('/>')) {
      const opening = /^<([A-Za-z][\w:-]*)(?:\s|>)/.exec(token);
      if (opening?.[1] != null) openTags.push({ name: opening[1], opening: token });
    }
    return token;
  });
};

const collapseMultilineNotes = html =>
  html.replace(
    /<(footnote|note)(\s+[^>]*)?>([\s\S]*?)<\/\1>/g,
    (_, tagName, attributes = '', content) => {
      // Keep note verses inside the enclosing main-text line during splitting.
      const withVerseBreaks = content.replace(
        /(<poetry\b[^>]*>)([\s\S]*?)(<\/poetry>)/g,
        (_, opening, verses, closing) => opening + verses
          .replace(/\r\n?/g, '\n')
          .replace(/^\n|\n$/g, '')
          .replace(/\n/g, '<br/>') + closing,
      );
      return `<${tagName}${attributes}>${withVerseBreaks.replace(/\s*\n\s*/g, ' ')}</${tagName}>`;
    }
  );

const validateContentHtmlFragments = (lines, context = {}) => {
  lines.forEach(([fragment], lineIndex) => {
    try {
      new DOMParser({
        onError: (level, message) => {
          if (level === 'error') throw new Error(message);
        },
      }).parseFromString(
        `<content>${fragment}</content>`, 'text/xml',
      );
    } catch (error) {
      const { workId = '?', textId = '?', blockType = '?' } = context;
      throw new Error(
        `Ugyldigt content_html-fragment: værk=${workId}, tekst=${textId}, ` +
        `blok=${blockType}, linje=${lineIndex}: ${JSON.stringify(fragment)} (${error.message})`,
      );
    }
  });
  return lines;
};

const htmlToXml = (html, collected, isPoetry, context) => {
  if (html == null) {
    return null;
  }
  const escapedLessThanPlaceholder = '\uE000KALLIOPE_LT\uE001';
  const escapedGreaterThanPlaceholder = '\uE000KALLIOPE_GT\uE001';
  html = html
    .replace(/&lt;/g, escapedLessThanPlaceholder)
    .replace(/&gt;/g, escapedGreaterThanPlaceholder);
  const regexp = /<xref.*?(digt|poem|keyword|work|bible|dict)=['"]([^'"]*)['"][^>]*>/;
  html = html
    // Correction comments are inline documentation; preserve surrounding whitespace.
    .replace(/<!--\s*Rettelsesark:[\s\S]*?-->/g, '')
    .replace(/\n/g, '::NEWLINE-PLACEHOLDER::')
    .replace(
      /(^|::NEWLINE-PLACEHOLDER::)[ \t]*<!--.*?-->[ \t]*(::NEWLINE-PLACEHOLDER::|$)/g,
      (match, before) => before
    )
    .replace(/[ \t]*<!--.*?-->[ \t]*/g, match => {
      return /^[ \t]+<!--.*?-->[ \t]+$/.test(match) ? ' ' : '';
    })
    .replace(/::NEWLINE-PLACEHOLDER::/g, '\n');
  html = collapseMultilineNotes(html);
  if (['front', 'castList', 'picture'].includes(context?.blockType)) {
    // Structural source line breaks are formatting, not separate text lines.
    // Collapse notes first so embedded note poetry keeps its verse breaks.
    html = html.trim().replace(/\r?\n[ \t]*/g, ' ');
  }
  if (isPoetry) {
    // Marker strofenumre i hovedteksten efter sammenfoldning af noterne.
    html = html
      .replace(/^(\d+\.?)\s*$/gm, '<versenum>$1</versenum>')
      .replace(/^[ \t]*([IVXLCDM]+\.?) *$/gm, '<versenum>$1</versenum>')
      .replace(/^\[(\d+\.?)\]\s*$/gm, '<versenum>[$1]</versenum>');
  }
  let decoded = decodeXmlCharacterReferences(
    replaceDashes(
      html
        .replace(/\n *(----*) *\n/g, (match, p1) => {
          return `\n<hr width="${p1.length}"/>\n`;
        })
        .replace(/\n *(====*) *\n/g, (match, p1) => {
          return `\n<hr width="${p1.length}" class="double"/>\n`;
        })
        .replace(/^((?:<pb\b[^>]*\/>)*)( +)/gm, (match, prefix, spaces) => {
          return prefix + '\u00a0'.repeat(2 * spaces.length);
        })
        .replace(/^( *[_\*\- ]+ *)$/gm, (match, p1) => {
          // <nonum> på afskillerlinjer som f.eks. "* * *" eller "___"
          return `<nonum>${p1}</nonum>`;
        })
        .replace(/^\n/, '')
        .replace(/^ *(<right>.*)$/gm, '$1')
        .replace(/^ *(<center>.*)$/gm, '$1')
    )
  );
  decoded = balanceMultilineTags(
    decoded
      .replaceAll(escapedLessThanPlaceholder, '&lt;')
      .replaceAll(escapedGreaterThanPlaceholder, '&gt;')
  );

  decoded = decoded.replace(/<footnote\b[^>]*\sauthor\s*=\s*["']([^"']+)["'][^>]*>/g, (opening, id) => {
    const person = collected?.poets?.get(id);
    if (person == null) {
      throw new Error(`Ukendt ophav til fodnote: ${id} (${context?.textId ?? '?'}).`);
    }
    const name = poetName(person);
    const label = person.name.lastname ?? name;
    return opening.replace(/(\/?>)$/, ` author_name="${escapeXml(name)}" author_label="${escapeXml(label)}"$1`);
  });

  while (decoded.match(regexp)) {
    decoded = decoded.replace(regexp, (_, type, id) => {
      if (type === 'poem') {
        const ranges = _.match(/\s(?:target-)?verses="[^"]+"/g) ?? [];
        const meta = collected.texts.get(id);
        if (meta == null) {
          const error = `xref dead poem link: ${id}`;
          throw error;
        } else {
          return `<a poem="${id}"${ranges.join('')}>»${meta.title}«</a>`;
        }
      } else if (type === 'keyword') {
        const meta = collected.keywords.get(id);
        if (meta == null) {
          const error = `xref dead keyword link: ${id}`;
          throw error;
        } else {
          return `<a ${type}="${id}">${meta.title}</a>`;
        }
      } else if (type === 'dict') {
        const meta = collected.dict.get(id);
        if (meta == null) {
          const error = `xref dead dictionary link: ${id}`;
          throw error;
        } else {
          return `<a dict="${id}">${meta.title}</a>`;
        }
      } else if (type === 'bible') {
        const originalAttribute = `${id}`;
        id = id.replace(/^bibel/, '');
        let verses = id.match(/,(.*)$/);
        if (verses != null) {
          id = id.replace(',' + verses[1], '');
          verses = verses[1];
        }
        let chapter = id.match(/(\d+)$/);
        if (chapter != null) {
          const chapterDigits = chapter[1];
          id = id.slice(0, -chapterDigits.length);
          chapter = chapterDigits.replace(/^0*/, '');
        } else {
          const error = `xref dead bible link: ${originalAttribute}`;
          throw error;
        }
        const abbr = bible.abbrevations[id];
        if (abbr == null) {
          const error = `xref dead bible link: ${originalAttribute}`;
          throw error;
        } else if (verses == null) {
          return `<a bible="${originalAttribute}">${abbr}${chapter}</a>`;
        } else {
          return `<a bible="${originalAttribute}">${abbr}${chapter},${verses}</a>`;
        }
      }
    });
  }

  // Keep the verse label outside the anchor and preserve source typography.
  const labelVerses = fragment => fragment.replace(
    /<a\b(?=[^>]*\spoem=")[^>]*\sverses="([^"]+)"[^>]*>[\s\S]*?<\/a>/gu,
    (anchor, verses) => `${anchor}, vers ${verses.replace('-', '–').replace(/ff$/u, ' ff.')}`,
  );
  if (context?.editorial === true) {
    decoded = labelVerses(decoded);
  } else if (decoded.includes(' verses=')) {
    decoded = decoded.replace(
      /<(note|footnote)\b[^>]*\seditorial="true"[^>]*>[\s\S]*?<\/\1>/gu,
      labelVerses,
    );
  }

  // Hvis teksten har sine egne linjenummeringer (f.eks. til Aarestrups strofenumre,
  // folkeviser, biblen eller margin-tekster) skal automatisk linjenummerering skippes.
  const hasOwnDisplayNums =
    decoded.indexOf('<num>') > -1 || decoded.indexOf('<margin>') > -1;

  let lineNum = 1;
  const lines = decoded.split('\n').map(l => {
    let options = {};
    if (l.indexOf('<resetnum/>') > -1) {
      lineNum = 1;
      l = l.replace('<resetnum/>', '');
    }
    const skipNumForLine =
      l.indexOf('<versenum>') > -1 ||
      l.indexOf('<nonum>') > -1 ||
      l.indexOf('<asterism') > -1 ||
      l.indexOf('<wrap>') > -1 ||
      l.match(/^\s*$/) ||
      l.match(/^\s*<hr[^>]*>\s*$/);
    if (!skipNumForLine) {
      options.num = lineNum;
      if (isPoetry && lineNum % 5 == 0 && !hasOwnDisplayNums) {
        options.displayNum = lineNum;
      }
      lineNum += 1;
    }
    l = l.replace(/<nonum>/g, '').replace(/<\/nonum>/g, '');

    if (l.indexOf('<num>') > -1) {
      options.displayNum = l.match(/<num>(.*)<\/num>/)[1];
      l = l.replace(/<num>(.*)<\/num>/, '');
    }
    if (isPoetry === true) {
      l = l.replace(/<margin\s+side=["']right["']\s*>(.*?)<\/margin>/g,
        (_, text) => {
          options.rightMargin = text;
          return '';
        });
    }
    if (isPoetry && l.indexOf('<margin>') > -1) {
      options.margin = l.match(/<margin>(.*)<\/margin>/)[1];
      l = l.replace(/<margin>(.*)<\/margin>/, '');
    }
    if (l.includes('<asterism')) options.center = true;
    const centerLine = /^((?:<pb\b[^>]*\/>\s*)*)<center>((?:(?!<\/?center>).)*)<\/center>((?:<br\s*\/>)*)$/.exec(l);
    if (centerLine != null) {
      l = centerLine[1] + centerLine[2] + centerLine[3];
      options.center = true;
    }
    const rightLine = /^((?:<pb\b[^>]*\/>\s*)*)<right>((?:(?!<\/?right>).)*)<\/right>((?:<br\s*\/>)*)$/.exec(l);
    if (rightLine != null) {
      l = rightLine[1] + rightLine[2] + rightLine[3];
      options.right = true;
    }
    if (l.indexOf('<wrap>') > -1) {
      l = l.replace('<wrap>', '').replace('</wrap>', '');
      options.wrap = true;
    }
    if (l.indexOf('<hr ') > -1) {
      options.hr = true;
    }
    l = l.replace(/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-f]+);)/gi, '&amp;');
    // Marker linjer som skal igennem XML parseren client-side.
    if (l.match(/<.*>/)) {
      options.html = true;
    }
    if (Object.keys(options).length > 0) {
      return [l, options];
    } else {
      return [l];
    }
  });

  return validateContentHtmlFragments(lines, context);
};

export {
  safeMkdir,
  fileExists,
  removeFile,
  fileModifiedTime,
  loadJSON,
  loadText,
  loadFile,
  writeJSON,
  writeText,
  htmlToXml,
  validateContentHtmlFragments,
  replaceDashes,
  buildThumbnails,
  resizeImage,
};
