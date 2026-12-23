import { periodicalReference } from './periodical.js';
import { escapeXml } from './source.js';
import { sourceWorkKey } from './work-cache.js';
import {
  isFileModified,
  loadCachedJSON,
  writeCachedJSON,
  force_reload as globalForceReload,
} from '../libs/caching.js';
import {
  safeMkdir,
  writeJSON,
  htmlToXml,
  fileExists,
  removeFile,
} from '../libs/helpers.js';
import {
  loadXMLDoc,
  safeGetText,
  safeGetAttr,
  getElementsByTagNames,
  getElementsByTagName,
  getChildrenByTagName,
  getChildByTagName,
  safeGetOuterXML,
  safeGetInnerXML,
} from './xml.js';
import { poetName, workLinkName } from './formatting.js';
import { primaryTextVariantId } from './variants.js';
import { loadExternalIdentifiers } from './external-identifiers.js';
import { createProgressReporter } from './progress.js';

const person_mentions_dirty = new Set();

const refsEqual = (left, right) =>
  JSON.stringify(left || { mention: [], translation: [] }) ===
  JSON.stringify(right || { mention: [], translation: [] });

const collectPersonOrKeywordRefs = refsByFile => {
  const collectedRefs = new Map();
  const register = ({ toKey, fromPoemId, type, toPoemId }) => {
    const collection = collectedRefs.get(toKey) || {
      mention: [],
      translation: [],
    };
    if (type === 'mention') {
      if (
        collection.mention.indexOf(fromPoemId) === -1 &&
        !collection.translation.some(t => t.translationPoemId === fromPoemId)
      ) {
        collection.mention.push(fromPoemId);
      }
    } else if (type === 'translation') {
      const mentionIndex = collection.mention.indexOf(fromPoemId);
      if (mentionIndex > -1) {
        collection.mention.splice(mentionIndex, 1);
      }
      if (
        !collection.translation.some(
          t => t.translationPoemId === fromPoemId
        )
      ) {
        collection.translation.push({
          translationPoemId: fromPoemId,
          translatedPoemId: toPoemId,
        });
      }
    }
    collectedRefs.set(toKey, collection);
  };
  refsByFile.forEach(refs => refs.forEach(register));
  return collectedRefs;
};

const build_person_or_keyword_refs = (collected) => {
  const cachedRefs = new Map(
    loadCachedJSON('collected.person_or_keyword_refs') || []
  );
  let refsByFile = globalForceReload
    ? new Map()
    : new Map(
        loadCachedJSON('collected.person_or_keyword_refs_by_file') || []
      );
  const collectorChanged = isFileModified('tools/build-static/mentions.js');
  const forced_reload = refsByFile.size === 0 || collectorChanged === true;

  let found_changes = false;
  const regexps = [
    { regexp: /xref poem="(?<poem>[^"]*)"/g, type: 'text' },
    { regexp: /a poem="(?<poem>[^"]*)"/g, type: 'text' },
    {
      regexp: /xref type="(?<type>[^"]*)" poem="(?<poem>[^"]*)"/g,
      type: 'text',
    },
    {
      regexp: /xref poem="(?<poem>[^"]*)" type="(?<type>[^"]*)"/g,
      type: 'text',
    },
    { regexp: /a type="(?<type>[^"]*)" poem="(?<poem>[^"]*)"/g, type: 'text' },
    { regexp: /xref bible="(?<poem>[^",]*)/g, type: 'text' },
    { regexp: /a ()person="([^"]*)"/g, type: 'person' },
    { regexp: /a ()poet="([^"]*)"/g, type: 'person' },
    { regexp: /picture[^>]*()artist="([^"]*)"/g, type: 'person' },
    {
      regexp: /picture[^>]*\s(?:artwork|ref)="([^"]*)"/g,
      type: 'pictureref',
    },
  ];

  const knownFiles = new Set();
  collected.workids.forEach((workIds, poetId) => {
    workIds.forEach((workId) => {
      const filename = `fdirs/${poetId}/${workId}.xml`;
      if (!fileExists(filename)) {
        return;
      }
      knownFiles.add(filename);
      const fileModified = isFileModified(filename);
      if (
        !forced_reload &&
        refsByFile.has(filename) &&
        !fileModified
      ) {
        return;
      } else {
        found_changes = true;
      }
      const fileRefs = [];
      const register = (toKey, fromPoemId, type, toPoemId) => {
        if (type !== 'mention' && type !== 'translation') {
          throw new Error(
            `${filename} ${fromPoemId}: has xref with unknown type ${type}`
          );
        }
        fileRefs.push({ toKey, fromPoemId, type, toPoemId });
      };
      let doc = loadXMLDoc(filename);
      getElementsByTagNames(doc, ['text', 'section'])
        .filter((s) => safeGetAttr(s, 'id') != null)
        .forEach((text) => {
          const fromId = safeGetAttr(text, 'id');
          const fromText = collected.texts.get(fromId);
          const fromPoetId = fromText == null ? poetId : fromText.poetId;
          const head = getChildByTagName(text, 'head');
          const body = getChildByTagName(text, 'body');
          const front = getChildByTagName(text, 'front');
          const notes = [
            ...getElementsByTagNames(head, ['note', 'picture']),
            ...getElementsByTagNames(front, ['note', 'footnote']),
            ...getElementsByTagNames(body, ['note', 'footnote']),
          ];
          notes.forEach((note) => {
            const originalPoetId = safeGetAttr(note, 'unknown-original-by');
            if (originalPoetId != null) {
              register(originalPoetId, fromId, 'translation', null);
            }
            regexps.forEach((rule) => {
              let match;
              while (
                (match = rule.regexp.exec(safeGetOuterXML(note))) != null
              ) {
                if (rule.type === 'text') {
                  const refType = match.groups.type || 'mention';
                  const toPoemId = match.groups.poem.replace(/,.*$/, '');
                  const toText = collected.texts.get(toPoemId);
                  if (toText != null) {
                    const toPoetId = toText.poetId;
                    if (toPoetId !== fromPoetId) {
                      // Skip self-refs
                      register(toPoetId, fromId, refType, toPoemId);
                    }
                  } else {
                    throw new Error(
                      `${filename} ${fromId}: points to unknown text ${toPoemId}`
                    );
                  }
                } else if (rule.type === 'person') {
                  const toPoetId = match[2];
                  register(toPoetId, fromId, 'mention');
                } else if (rule.type === 'pictureref') {
                  const pictureRef = match[1];
                  if (!pictureRef.match('/')) {
                    throw new Error(
                      `${filename} ${fromId}: points has illegal picture ref ${pictureRef}.
                      It should be on the form "{artist-id}/{picture-id}" or "kunst/{picture-id}"`
                    );
                  }
                  const picture = collected.artwork.get(pictureRef);
                  if (picture == null) {
                    throw new Error(
                      `${filename} ${fromId}: points to unknown picture ${pictureRef}`
                    );
                  }
                  register(picture.artistId, fromId, 'mention');
                }
              }
            });
          });
          const keywords = safeGetText(head, 'keywords') || '';
          if (keywords.trim().length > 0) {
            keywords.split(',').forEach((keyword) => {
              const keywordId = keyword.trim();
              if (keywordId.length === 0) {
                return;
              }
              register(keywordId, fromId, 'mention');
            });
          }
        });
      refsByFile.set(filename, fileRefs);
    });
  });
  Array.from(refsByFile.keys()).forEach(filename => {
    if (!knownFiles.has(filename)) {
      refsByFile.delete(filename);
      found_changes = true;
    }
  });
  const person_or_keyword_refs = collectPersonOrKeywordRefs(refsByFile);
  if (found_changes) {
    const allKeys = new Set([
      ...cachedRefs.keys(),
      ...person_or_keyword_refs.keys(),
    ]);
    allKeys.forEach(key => {
      if (!refsEqual(cachedRefs.get(key), person_or_keyword_refs.get(key))) {
        person_mentions_dirty.add(key);
      }
    });
    writeCachedJSON(
      'collected.person_or_keyword_refs',
      Array.from(person_or_keyword_refs)
    );
    writeCachedJSON(
      'collected.person_or_keyword_refs_by_file',
      Array.from(refsByFile)
    );
  }
  collected.person_or_keyword_refs = person_or_keyword_refs;
};

const build_mentions_data = (
  poet,
  poetId,
  collected,
  build_html,
  identifiers = {},
) => {
  let data = {
    poet,
    identifiers,
    mentions: [],
    translations: [],
    primary: [],
    secondary: [],
  };
  const refs = collected.person_or_keyword_refs.get(poetId);
  if (refs != null) {
    const seenTranslations = new Set();
    const seenTranslationKeys = new Set();
    data.translations = refs.translation
      .map((t) => {
        const translationPoemId = primaryTextVariantId(
          t.translationPoemId,
          collected
        );
        const translatedPoemId =
          t.translatedPoemId == null
            ? null
            : primaryTextVariantId(t.translatedPoemId, collected);
        return {
          translationPoemId,
          translatedPoemId,
        };
      })
      .filter((t) => {
        const key = `${t.translationPoemId}:${t.translatedPoemId || ''}`;
        if (seenTranslationKeys.has(key)) {
          return false;
        }
        seenTranslationKeys.add(key);
        return true;
      })
      .map((t) => {
        const { translationPoemId, translatedPoemId } = t;
        const translationPoem = collected.texts.get(translationPoemId);
        if (translationPoem == null) {
          throw new Error(
            `${poetId}: translation text ${translationPoemId} (from ${t.translationPoemId}) not found in texts.`
          );
        }
        let translatedPoem = null;
        if (translatedPoemId != null) {
          translatedPoem = collected.texts.get(translatedPoemId);
          if (translatedPoem == null) {
            throw `${translatedPoemId} not found in texts.`;
          }
          seenTranslations.add(translationPoemId);
        }
        const result = {
          translation: {
            poem: translationPoem,
            work: collected.works.get(
              sourceWorkKey(translationPoem)
            ),
            poet: collected.poets.get(translationPoem.poetId),
          },
        };
        if (translatedPoem != null) {
          result.translated = {
            poem: translatedPoem,
            work: collected.works.get(
              sourceWorkKey(translatedPoem)
            ),
          };
        }
        return result;
      });
    const seenMentionIds = new Set();
    data.mentions = refs.mention
      .map((id) => {
        // Hvis en tekst har varianter som også henviser til denne,
        // vil vi kun vise den ældste variant.
        return primaryTextVariantId(id, collected);
      })
      .filter((id) => {
        if (seenMentionIds.has(id)) {
          return false;
        }
        seenMentionIds.add(id);
        return true;
      })
      // En omtale kan komme fra en anden variant af samme oversættelse.
      .filter((id) => !seenTranslations.has(id))
      .map(build_html);
  }

  ['primary', 'secondary'].forEach((filename) => {
    const biblioXmlPath = `fdirs/${poet.id}/bibliography-${filename}.xml`;
    const doc = loadXMLDoc(biblioXmlPath);
    if (doc != null) {
      data[filename] = getElementsByTagName(doc, 'item').map((line) => {
        return htmlToXml(safeGetInnerXML(line), collected);
      });
    } else {
      data[filename] = [];
    }
  });

  return data;
};

const build_mentions_json = (collected) => {
  const progress = createProgressReporter('Skrev mentions.json-filer', 100);
  const build_html = (poemId) => {
    const meta = collected.texts.get(poemId);
    if (meta == null) {
      throw `Unknown poem ${poemId}`;
    }
    const poetObj = collected.poets.get(meta.poetId);
    if (poetObj == null) {
      throw `Unknown poet ${meta.poetId}`;
    }
    const poet = poetName(poetObj);
    const work = collected.works.get(sourceWorkKey(meta));
    if (work == null) {
      throw `${poemId} references unknown work ${
        sourceWorkKey(meta)
      }`;
    }
    const issue = periodicalReference(meta, work);
    const publication = issue == null ? workLinkName(work) : `${escapeXml(issue.title)}, ${issue.details}`;
    const workNameFormattet = work.id === 'andre' ? '' : ` - ${publication}`;
    return [
      [
        `${poet}: <a poem="${poemId}">»${meta.title}«</a>${workNameFormattet}`,
        { html: true },
      ],
    ];
  };

  collected.poets.forEach((poet, poetId) => {
    const outFilename = `public/api/${poet.id}/mentions.json`;
    if (!poet.has_mentions) {
      removeFile(outFilename);
      return;
    }
    const biblioFilesAreModifed =
      isFileModified(`fdirs/${poet.id}/bibliography-primary.xml`) ||
      isFileModified(`fdirs/${poet.id}/bibliography-secondary.xml`);
    const externalIdentifiersModified = isFileModified(
      `fdirs/${poet.id}/info.xml`,
      'common/external-identifiers.js',
      'tools/build-static/external-identifiers.js',
    );
    const shouldRebuild =
      isFileModified('tools/build-static/mentions.js', 'tools/build-static/periodical.js') ||
      collected.person_or_keyword_refs.get(poetId)?.mention.some(id => {
        const text = collected.texts.get(id);
        return text != null && collected.changedSourceWorkKeys.has(sourceWorkKey(text));
      }) === true ||
      biblioFilesAreModifed ||
      externalIdentifiersModified ||
      person_mentions_dirty.has(poet.id) ||
      collected.poetMetadataDirty?.has(poet.id) ||
      !fileExists(outFilename);
    if (!shouldRebuild) {
      return;
    }

    safeMkdir(`public/api/${poet.id}`);
    let data = build_mentions_data(
      poet,
      poetId,
      collected,
      build_html,
      loadExternalIdentifiers(poetId),
    );

    writeJSON(outFilename, data);
    progress.increment();
  });
  progress.finish();
};

export {
  build_person_or_keyword_refs,
  build_mentions_data,
  build_mentions_json,
  collectPersonOrKeywordRefs,
};
