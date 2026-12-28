import { DOMParser } from '@xmldom/xmldom';
import { htmlToXml } from '../libs/helpers.js';
import { build_museum_url } from './museums.js';
import {
  getChildByTagName,
  getChildrenByTagName,
  getElementByTagName,
  getElementsByTagName,
  getElementsByTagNames,
  safeGetText,
  safeGetAttr,
  safeGetInnerXML,
  safeGetInnerXMLWithout,
  getIdentifiers,
  identifierAllowlist,
  safeTrim,
} from './xml.js';
import { poetName } from './formatting.js';
import { imageSizeSync } from './image.js';
import { mapLimit } from './concurrency.js';
import { escapeXml, parseSourceBibliography } from './source.js';

const publicPathFromSrc = src => `public${src}`;

const knownPictureAttrs = new Set([
  // Reference to a shared artwork entry, e.g. "cranach/luther".
  'artwork',
  // Optional CSS clip-path used to crop the displayed image.
  'clip-path',
  // Local image id, primarily in artwork and portrait registries.
  'id',
  // Explicit link to the image's source page.
  'href',
  // Museum inventory number.
  'invnr',
  // Language for image text or description content.
  'lang',
  // Museum id used for remote collection links.
  'museum',
  // Museum object id used for remote collection links.
  'objid',
  // Reference to a shared portrait entry, e.g. "hugo/p1".
  'portrait',
  // Marks the preferred image when several pictures are available.
  'primary',
  // Legacy generic picture reference.
  'ref',
  // Alternative source used when a square crop is needed.
  'square-src',
  // Direct image source path.
  'src',
  // Artwork subject id, primarily in artwork registries.
  'subject',
  // Local picture type/classification.
  'type',
  // Artwork or portrait year.
  'year',
]);

const validate_picture_attrs = (pictureNode, onError) => {
  for (let i = 0; i < pictureNode.attributes.length; i++) {
    const attrName = pictureNode.attributes.item(i).name;
    if (!knownPictureAttrs.has(attrName)) {
      onError(`fandt ukendt picture-attribut "${attrName}"`);
    }
  }
};

const get_local_picture_content = (pictureNode) => {
  if (getChildByTagName(pictureNode, 'description') != null) {
    return {
      description: safeTrim(safeGetInnerXML(
        getChildByTagName(pictureNode, 'description')
      )),
      note: safeTrim(safeGetInnerXML(getChildByTagName(pictureNode, 'picture-note'))),
    };
  }
  return {
    description: safeTrim(safeGetInnerXMLWithout(pictureNode, ['identifiers', 'transcription'])),
    note: null,
  };
};

const get_artwork_picture = async (
  pictureNode,
  artworkRef,
  collected,
  onError
) => {
  if (artworkRef.indexOf('/') === -1) {
    onError(`fandt en ulovlig artwork "${artworkRef}" uden mappe-angivelse`);
  }
  const artwork = collected.artwork.get(artworkRef);
  if (artwork == null) {
    onError(
      `fandt en artwork "${artworkRef}" som ikke matcher noget kendt billede.`
    );
  }
  const primary = safeGetAttr(pictureNode, 'primary') == 'true';
  const year = safeGetAttr(pictureNode, 'year');
  const clipPath = safeGetAttr(pictureNode, 'clip-path');
  const artist = collected.poets.get(artwork.artistId);
  return {
    artist,
    lang: artwork.lang,
    src: artwork.src,
    year: year ?? artwork.year,
    clipPath: clipPath ?? artwork.clipPath,
    size: await imageSizeSync(publicPathFromSrc(artwork.src)),
    remoteUrl: artwork.remoteUrl,
    museum: artwork.museum,
    content_lang: artwork.content_lang,
    content_html: artwork.content_html,
    note_html: artwork.note_html,
    identifiers: artwork.identifiers ?? {},
    primary,
  };
};

const get_portrait_picture = async (
  pictureNode,
  portraitRef,
  collected,
  onError
) => {
  if (portraitRef.indexOf('/') === -1) {
    onError(`fandt en ulovlig portrait "${portraitRef}" uden mappe-angivelse`);
  }
  const [poetId, portraitId] = portraitRef.split('/');
  const portrait =
    collected.artwork.get(`portrait/${poetId}/${portraitId}`) ||
    collected.artwork.get(`portrait/${poetId}/${portraitId}.jpg`);
  if (portrait == null) {
    onError(
      `fandt en portrait "${portraitRef}" som ikke matcher noget kendt portræt.`
    );
  }
  const primary = safeGetAttr(pictureNode, 'primary') == 'true';
  return {
    ...portrait,
    primary: primary || portrait.primary,
  };
};

// Returns raw {title: string, prefix?: string}
// Both can be converted to xml using htmlToXml(...)
const extractTitle = (head, type) => {
  const element = getChildByTagName(head, type);
  if (element == null) {
    return null;
  }
  let title = safeGetInnerXML(element);
  if (title == null || title.trim().length === 0) {
    return null;
  }
  const parts = title.match(/<num>([^<]*)<\/num>(.*)$/s);
  if (parts != null && parts[1].trim().length > 0) {
    return {
      prefix: parts[1],
      title: parts[2],
    };
  } else if (parts != null) {
    return { title: parts[2] };
  }
  const emptyNum = title.match(/<num\s*\/>\s*(.*)$/s);
  if (emptyNum != null) {
    return { title: emptyNum[1] };
  } else {
    return { title: title };
  }
};

const stripTitleNotes = title => {
  if (title == null) {
    return null;
  }
  const document = new DOMParser().parseFromString(
    `<content>${title.title}</content>`,
    'text/xml'
  );
  for (const note of getElementsByTagNames(document, ['footnote', 'note'])) {
    note.parentNode.removeChild(note);
  }
  return {
    ...title,
    title: safeGetInnerXML(document.documentElement),
  };
};

const titleText = title => {
  const titleWithoutNotes = stripTitleNotes(title);
  if (titleWithoutNotes == null) {
    return null;
  }
  const document = new DOMParser().parseFromString(
    `<content>${titleWithoutNotes.title}</content>`,
    'text/xml'
  );
  return safeGetText(document.documentElement);
};

const countHeadingFootnotes = head =>
  ['titleblock', 'title', 'subtitle', 'suptitle'].reduce((count, tag) => {
    const heading = getChildByTagName(head, tag);
    return count + getElementsByTagName(heading, 'footnote').length;
  }, 0);

const effectiveTextTitles = ({ firstline, title, indextitle, linktitle }) => ({
  indexTitle: indextitle ?? title ?? firstline,
  linkTitle: linktitle ?? indextitle ?? title ?? firstline,
});

const extractSubtitles = (head, tag = 'subtitle', collected, fragmentContext = {}) => {
  let subtitles = null;
  const subtitle = getElementByTagName(head, tag);
  if (subtitle && getElementsByTagName(subtitle, 'line').length > 0) {
    subtitles = getElementsByTagName(subtitle, 'line').map(s => {
      return htmlToXml(safeGetInnerXML(s), collected, true, {
        ...fragmentContext, blockType: tag,
      });
    });
  } else if (subtitle) {
    const subtitleString = safeGetInnerXML(subtitle);
    subtitles = [htmlToXml(subtitleString, collected, true, {
      ...fragmentContext, blockType: tag,
    })];
  }
  return subtitles;
};

const get_picture = async (pictureNode, srcPrefix, collected, onError) => {
  validate_picture_attrs(pictureNode, onError);

  const primary = safeGetAttr(pictureNode, 'primary') == 'true';
  let src = safeGetAttr(pictureNode, 'src');
  const artworkRef =
    safeGetAttr(pictureNode, 'artwork') || safeGetAttr(pictureNode, 'ref');
  const portraitRef = safeGetAttr(pictureNode, 'portrait');
  const year = safeGetAttr(pictureNode, 'year');
  const museumId = safeGetAttr(pictureNode, 'museum');
  const clipPath = safeGetAttr(pictureNode, 'clip-path');
  const remoteUrl = build_museum_url(pictureNode, collected);
  const identifiers = getIdentifiers(pictureNode, identifierAllowlist.picture);
  if (src != null) {
    const { description, note } = get_local_picture_content(pictureNode);
    const transcriptionNode = getChildByTagName(pictureNode, 'transcription');
    const transcription = transcriptionNode == null
      ? null
      : transcriptionNode.textContent.trim();
    const lang = safeGetAttr(pictureNode, 'lang') || 'da';
    if (src.charAt(0) !== '/') {
      src = srcPrefix + '/' + src;
    }
    return {
      lang,
      src,
      year,
      clipPath,
      size: await imageSizeSync(publicPathFromSrc(src)),
      remoteUrl,
      museum: collected.museums.get(museumId),
      content_lang: 'da',
      content_html: htmlToXml(description, collected, false, { blockType: 'picture' }),
      note_html: htmlToXml(note, collected),
      transcription,
      identifiers,
      primary,
    };
  } else if (artworkRef != null) {
    if (getChildByTagName(pictureNode, 'identifiers') != null) {
      onError('et picture med artwork må ikke have egne <identifiers>.');
    }
    return await get_artwork_picture(
      pictureNode,
      artworkRef,
      collected,
      onError
    );
  } else if (portraitRef != null) {
    if (getChildByTagName(pictureNode, 'identifiers') != null) {
      onError('et picture med portrait må ikke have egne <identifiers>.');
    }
    return await get_portrait_picture(
      pictureNode,
      portraitRef,
      collected,
      onError
    );
  }
};

const getNoteType = note => {
  const explicitType = safeGetAttr(note, 'type');
  const hasTranslationSource = getElementsByTagName(note, 'xref').some(
    xref => safeGetAttr(xref, 'type') === 'translation'
  );
  return explicitType || (hasTranslationSource ? 'translation-source' : null);
};

// context contains keys for any `${var}` that's to be replaced in the note texts.
const get_notes = (head, collected, context = {}, fragmentContext = {}) => {
  const notes = getChildByTagName(head, 'notes');
  const resultNotes = (getChildrenByTagName(notes, 'note') ?? []).map(note => {
    const lang = safeGetAttr(note, 'lang') || 'da';
    const type = getNoteType(note);
    const unknownOriginalByPoetId = safeGetAttr(note, 'unknown-original-by');
    const replaceContextPlaceholders = s => {
      return s.replace(/\$\{(.*?)\}/g, (_, p1) => {
        return context[p1];
      });
    };
    const result = {
      type,
      content_lang: lang,
      content_html: htmlToXml(
        replaceContextPlaceholders(safeGetInnerXML(note)),
        collected,
        false,
        { ...fragmentContext, blockType: 'note', editorial: safeGetAttr(note, 'editorial') === 'true' },
      ),
    };
    if (safeGetAttr(note, 'editorial') === 'true') {
      result.editorial = true;
    }
    if (unknownOriginalByPoetId != null) {
      result.type = 'unknown-original';
      result.unknownOriginalBy = collected.poets.get(unknownOriginalByPoetId);
    }
    return result;
  });
  if (head?.tagName === 'workhead') {
    const pseudonyms = new Set(getChildrenByTagName(head, 'source').flatMap(source =>
      (parseSourceBibliography(source)?.authors ?? [])
        .filter(author => author.realname != null)
        .map(author => author.name)
    ));
    for (const pseudonym of pseudonyms) {
      resultNotes.push({
        type: null,
        editorial: true,
        content_lang: 'da',
        content_html: htmlToXml(`Udgivet under pseudonymet ${escapeXml(pseudonym)}.`, collected),
      });
    }
  }
  return resultNotes;
};

const get_pictures = (head, srcPrefix, xmlFilename, collected) => {
  const onError = message => {
    throw `${xmlFilename}: ${message}`;
  };
  return mapLimit(
    getElementsByTagName(head, 'picture'),
    async p => {
      return await get_picture(p, srcPrefix, collected, onError);
    }
  );
};

export const extractPublicationFlags = element => {
  for (const name of ['debut', 'first-print']) {
    if (element.hasAttribute(name) && element.getAttribute(name) !== 'true') {
      throw new Error(`Tekst ${element.getAttribute('id')}: ${name} skal være "true" eller udelades.`);
    }
  }
  return {
    ...(element.hasAttribute('debut') ? { debut: true } : {}),
    ...(element.hasAttribute('first-print') ? { firstPrint: true } : {}),
  };
};

export const publicationFlagsForApi = meta => ({
  ...(meta.debut === true ? { debut: true } : {}),
  ...(meta.firstPrint === true ? { first_print: true } : {}),
});

const extractDates = head => {
  const dates = getChildByTagName(head, 'dates');
  const result = {};
  if (dates != null) {
    for (const type of ['published', 'event', 'performed', 'written']) {
      const values = [...new Set(getChildrenByTagName(dates, type).map(node => node.textContent.trim()))];
      result[type] = values[0] ?? null;
      if (values.length > 1) {
        result.additional ??= [];
        result.additional.push(...values.slice(1).map(date => ({ type, date })));
      }
    }
  }
  return result;
};

export {
  extractTitle,
  stripTitleNotes,
  titleText,
  countHeadingFootnotes,
  effectiveTextTitles,
  extractSubtitles,
  extractDates,
  getNoteType,
  get_notes,
  get_pictures,
  get_picture,
  get_local_picture_content,
  validate_picture_attrs,
};

export const extractTitleBlock = (head, collected, context = {}) => {
  const block = getElementByTagName(head, 'titleblock');
  if (block == null) return null;
  return getElementsByTagName(block, 'part').map(part => ({
    type: part.getAttribute('type'),
    align: part.getAttribute('align') ?? 'left',
    size: part.getAttribute('size') ?? 'normal',
    blocks: Array.from(part.childNodes).filter(node => node.nodeType === 1).map(node => ({
      type: node.nodeName,
      content: htmlToXml(safeGetInnerXML(node), collected, node.nodeName === 'line', context),
    })),
  }));
};

// Keep the full first line for indexing. Only the contents use an excerpt.
export function proseChapter(head) {
  const part = head?.parentNode;
  if (part?.nodeName !== 'text' || getChildByTagName(head, 'title') != null ||
      getChildByTagName(head, 'titleblock') != null ||
      getChildrenByTagName(head, 'suptitle')?.length !== 1) return null;
  const match = safeGetInnerXML(getChildByTagName(head, 'suptitle'))
    ?.trim().match(/^<num>\s*([IVXLCDM]+|[0-9]+)\.?\s*<\/num>$/i);
  if (match == null || getChildByTagName(getChildByTagName(part, 'body'), 'prose') == null) return null;
  const line = titleText(extractTitle(head, 'firstline'))?.trim().replace(/\s+/g, ' ');
  if (line == null || line.length === 0) return null;
  for (let node = part.parentNode; node != null; node = node.parentNode) {
    const work = node.nodeName === 'kalliopework';
    if (node.nodeName !== 'section' && work === false) continue;
    const container = getChildByTagName(node, work ? 'workhead' : 'head');
    const label = titleText(extractTitle(container, 'title'))?.trim();
    if (label == null || label.length === 0) continue;
    const number = match[1];
    const excerpt = line.length <= 45 ? line :
      (line.slice(0, 46).replace(/\s+\S*$/, '').slice(0, 45).trimEnd() + '\u00a0…');
    return {
      label, number,
      title: { title: escapeXml(label + ' ' + number) },
      toc: { prefix: number, title: '<i>' + escapeXml(excerpt) + '</i>' },
    };
  }
  return null;
}
