import { fullTextDatePattern, textDateEntries, addTextDates } from './build-static/text-dates.js';
import { extractTitleBlock } from './build-static/parsing.js';
import { embeddedContext } from './build-static/embedded-context.js';
import { embeddedTextIssues } from './build-static/embedded-text.js';
import { buildTextBlocks } from './build-static/text-blocks.js';
import fs from 'fs';
import { sectionIssue } from './build-static/periodical.js';
import { buildSeries, seriesMetadata } from './build-static/series.js';
import { changedDateTextIds } from './build-static/related-dates.js';
import { execSync } from 'child_process';
import path from 'path';
import { publishMetadataXml } from './build-static/metadata-xml.js';
import mkdirp from 'mkdirp';
import * as Paths from '../common/paths.js';
import * as CommonData from '../common/commondata.js';
import {
  compareNormalizedDate,
  extractYear,
  formattedYear,
  normalizeTimelineDate,
} from '../common/dates.js';
import { supportedLanguages } from '../common/languages.js';
import {
  isFileModified,
  markFileDirty,
  refreshFilesModifiedCache,
  force_reload as globalForceReload,
  loadCachedJSON,
  writeCachedJSON,
} from './libs/caching.js';
import {
  fileExists,
  safeMkdir,
  writeJSON,
  writeText,
  htmlToXml,
  replaceDashes,
  buildThumbnails,
} from './libs/helpers.js';
import {
  all_poet_ids,
  build_poets_first_pass,
  build_poets_json,
  build_poets_by_country_json,
  build_literary_periods_json,
} from './build-static/poets.js';
import {
  build_dict_first_pass,
  build_dict_second_pass,
} from './build-static/dict.js';
import {
  loadXMLDoc,
  safeGetText,
  safeGetAttr,
  getChildren,
  getChildByTagName,
  getChildrenByTagName,
  getChildrenByTagNames,
  getElementByTagName,
  getElementsByTagNames,
  safeGetInnerXML,
  getIdentifiers,
  identifierAllowlist,
  tagName,
} from './build-static/xml.js';
import { build_sitemap_xml } from './build-static/sitemap.js';
import { buildBiographies } from './build-static/biographies.js';
import { build_keywords } from './build-static/keywords.js';
import { canonicalKeywordId } from './build-static/keyword-taxonomy.js';
import { build_about_pages } from './build-static/about.js';
import { build_portraits_json } from './build-static/portraits.js';
import { build_todays_events_json } from './build-static/today.js';
import {
  effectiveTextTitles,
  countHeadingFootnotes,
  extractDates,
  extractPublicationFlags,
  publicationFlagsForApi,
  proseChapter,
  extractTitle,
  extractSubtitles,
  get_notes,
  get_pictures,
  stripTitleNotes,
  titleText,
} from './build-static/parsing.js';
import {
  build_person_or_keyword_refs,
  build_mentions_json,
} from './build-static/mentions.js';
import {
  build_variants,
  resolve_variants,
  primaryTextVariantId,
  editionSourceFilesForText,
} from './build-static/variants.js';
import { buildEditionReference, resolveEditionSource } from './build-static/edition-reference.js';
import { build_artwork } from './build-static/artwork.js';
import { flushImageSizeCache, imageSizeSync } from './build-static/image.js';
import {
  poetName,
  workName,
} from './build-static/formatting.js';
import {
  pageIntervalError,
  pageOnlySourceError,
} from './build-static/source-validation.js';
import {
  build_global_lines_json,
  build_poet_lines_json,
} from './build-static/lines.js';
import {
  build_museums,
  build_museum_pages,
  build_museum_url,
} from './build-static/museums.js';
import {
  b,
  print_benchmarking_results,
} from './build-static/benchmarking.js';
import {
  resolveSourceReference,
  resolveSourceDigitalUrlForText,
  resolveSourceFacsimileForText,
} from './build-static/source.js';
import { mapLimit } from './build-static/concurrency.js';
import { createProgressReporter } from './build-static/progress.js';
import {
  validateFirstlineMarkup,
  validateIndexTitleMarkup,
} from './build-static/validation.js';
import { build_works_toc, build_section_toc } from './build-static/toc.js';
import { update_elasticsearch } from './build-static/elastic.js';
import { loadExternalIdentifiers } from './build-static/external-identifiers.js';
import {
  build_textrefs,
  mark_ref_destinations_dirty,
  referenceSourceFilesForText,
} from './build-static/textrefs.js';
import { build_anniversaries_ical } from './build-static/ical.js';
import { buildLatestNews } from './build-static/news.js';
import {
  buildGlobalTimeline,
  buildPoetTimelineJson,
} from './build-static/timeline.js';
import {
  ANTHOLOGY_WORK_ID,
  buildCollectionIndexes,
  buildVirtualAnthologyWorks,
  isAnthologyText,
  resolveAuthorId,
  worksForPoet,
  textsForWork,
} from './build-static/anthologies.js';
import {
  obsoleteSourceWorkKeys,
  removeObsoleteTextFiles,
  removeTextsFromSourceWorks,
  sourceFilesForText,
  sourceWorkKey,
} from './build-static/work-cache.js';
import { parseAliases, buildTextAliasRedirects } from './build-static/textaliases.js';
import { updateSqliteIndex } from './build-static/sqlite-index.js';
import {
  buildCorpusDataset,
  buildTextRecord,
} from './build-static/corpus-dataset.js';
import { discoverPoetFiles } from './libs/poet-files.js';
import { buildWorkSourceMetadata } from './build-static/work-metadata.js';

const envFlag = (name) => {
  return ['1', 'true', 'yes'].includes(
    (process.env[name] || '').toLowerCase(),
  );
};

const skipImageThumbnails = envFlag('KALLIOPE_SKIP_IMAGE_THUMBNAILS');
const skipElasticsearch = envFlag('KALLIOPE_SKIP_ELASTICSEARCH');
const buildSqlite = process.argv.includes('--build-sqlite');
const showTimings = process.argv.includes('--timings');

let collected = {
  texts: new Map(),
  textsByPoet: new Map(),
  works: new Map(),
  workids: new Map(),
  keywords: new Map(),
  poets: new Map(),
  dict: new Map(),
  timeline: new Array(),
  person_or_keyword_reference: new Map(),
  changedWorkPoetIds: new Set(),
  corpusTextRecords: new Map(),
};

// Ready after second pass
let collected_works = new Map();
let textBuildProgress = null;

const build_bio_json = async (collected) => {
  const progress = createProgressReporter('Skrev bio.json-filer', 100);
  const codeModified = isFileModified(
    'tools/build-static.js',
    'tools/build-static/artwork.js',
    'tools/build-static/museums.js',
    'tools/build-static/timeline.js',
    'tools/build-static/parsing.js',
    'tools/build-static/external-identifiers.js',
    'common/external-identifiers.js',
  );
  const artworkModified = isFileModified(
    'content/museums.xml',
    'content/artwork.xml',
    ...Array.from(collected.poets.keys()).map(
      (poetId) => `fdirs/${poetId}/artwork.xml`,
    ),
  );
  const results = await mapLimit(
    Array.from(collected.poets.entries()),
    async (entry) => {
      const [poetId, poet] = entry;
      const poetMetadataModified = collected.poetMetadataDirty?.has(poetId);
      const bioSourceModified = isFileModified(
        'content/events.xml',
        ...worksForPoet(collected, poetId).flatMap(
          work => work.sourceFiles || []
        ),
        `fdirs/${poet.id}/info.xml`,
        `fdirs/${poet.id}/events.xml`,
        `fdirs/${poet.id}/portraits.xml`,
        `fdirs/${poet.id}/bio.xml`,
      );
      // Skip if all of the participating xml files aren't modified
      if (
        !poetMetadataModified &&
        !codeModified &&
        !artworkModified &&
        !bioSourceModified
      ) {
        return;
      }

      safeMkdir(`public/api/${poet.id}`);
      const bioXmlPath = `fdirs/${poet.id}/bio.xml`;
      const data = {
        poet,
        biographies: [],
        identifiers: loadExternalIdentifiers(poet.id),
      };
      const doc = loadXMLDoc(bioXmlPath);
      if (doc != null) {
        const bio = getChildByTagName(doc, 'bio');
        data.biographies = buildBiographies(bio, collected);
      }
      data.timeline = await buildPoetTimelineJson(poet, collected);
      data.portraits = await build_portraits_json(poet, collected);
      const destFilename = `public/api/${poet.id}/bio.json`;
      writeJSON(destFilename, data);
      progress.increment();
    },
  );
  progress.finish();
  return results;
};

const buildPoetWorkIds = () => {
  const result = discoverPoetFiles(all_poet_ids(), {
    previous: globalForceReload ? null : loadCachedJSON('poet-files'),
  });
  collected.poetFilesCache = result.cache;
  collected.changedWorkPoetIds = result.changedPoetIds;
  return result.workids;
};

const handle_text = async (
  poetId,
  workId,
  text,
  textType, // poem, prose, section
  resolve_prev_next,
  section_titles,
  placement = {},
) => {
  const sourcePoetId = placement.sourcePoetId || poetId;
  const sourceWorkId = placement.sourceWorkId || workId;
  const sourceTextId = safeGetAttr(text, 'id');
  const textId = placement.textId || sourceTextId;
  const textMeta = collected.texts.get(textId);
  const sourceFiles = [
    ...(placement.sourceFiles ?? sourceFilesForText(textMeta)),
    ...editionSourceFilesForText(sourceTextId, collected),
    ...referenceSourceFilesForText(sourceTextId, collected),
    ...(textMeta.type === 'section'
      ? textsForWork(collected, sourcePoetId, sourceWorkId)
          .map(item => `fdirs/${item.poetId}/info.xml`)
      : []),
  ];
  if (
    !collected.poetMetadataDirty?.has(textMeta.poetId) &&
    collected.changedSeriesIds.has(sourceTextId) === false &&
    collected.changedDateTextIds.has(sourceTextId) === false &&
    !isFileModified('tools/build-static.js', 'tools/build-static/anthologies.js',
      'tools/build-static/artwork.js', 'tools/build-static/parsing.js',
      'tools/build-static/text-dates.js', 'tools/build-static/series.js', 'tools/build-static/periodical.js',
      'tools/build-static/edition-reference.js', 'tools/build-static/source.js',
      'tools/build-static/textrefs.js', 'tools/build-static/text-blocks.js', 'tools/build-static/embedded-text.js',
      'tools/build-static/embedded-context.js',
      'tools/libs/helpers.js',
      'tools/build-static/toc.js', 'tools/build-static/xml.js',
      'components/poetname-helpers.js',
      'common/source-reference.js', ...sourceFiles)
  ) {
    return;
  }
  const poet = collected.poets.get(textMeta.poetId);
  const work = collected.works.get(sourceWorkKey(textMeta));
  const sourceWork = collected_works.get(
    sourcePoetId + '-' + sourceWorkId
  );

  const head = getChildByTagName(text, 'head');
  const textDates = extractDates(head);
  validateTextDates(textDates, sourcePoetId, sourceWorkId, sourceTextId);
  const chapter = proseChapter(head);
  const firstline = extractTitle(head, 'firstline');
  const title =
    extractTitle(head, 'title') ?? chapter?.title ??
    firstline ??
    extractTitle(head, 'linktitle');
  const effectiveTitles = effectiveTextTitles({
    firstline,
    title,
    indextitle: extractTitle(head, 'indextitle'),
    linktitle: extractTitle(head, 'linktitle'),
  });
  const indextitle = effectiveTitles.indexTitle;
  const linktitle = effectiveTitles.linkTitle;

  const keywords = safeGetText(head, 'keywords');

  const fragmentContext = { workId: sourceWorkId, textId: sourceTextId };
  let subtitles = extractSubtitles(head, 'subtitle', collected, fragmentContext);
  let suptitles = extractSubtitles(head, 'suptitle', collected, fragmentContext);
  const headingFootnoteCount = countHeadingFootnotes(head);

  let keywordsArray = [];
  if (keywords != null && keywords.length > 0) {
    const seenKeywordIds = new Set();
    keywordsArray = keywords.split(',').map(rawKeywordId => {
      const inputId = rawKeywordId.trim();
      const k =
        collected.poets.has(inputId) === false &&
        collected.keywords.has(inputId) === true
          ? canonicalKeywordId(inputId, collected.keywords)
          : inputId;
      let type = null;
      let title = null;
      if (collected.poets.get(k) != null) {
        type = 'poet';
        title = poetName(collected.poets.get(k));
      } else if (collected.keywords.get(k) != null) {
        type = 'keyword';
        title = collected.keywords.get(k).title;
      } else {
        type = 'subject';
        title = k;
      }
      return {
        id: k,
        type,
        title,
      };
    }).filter(keyword => {
      if (seenKeywordIds.has(keyword.id)) {
        return false;
      }
      seenKeywordIds.add(keyword.id);
      return true;
    });
  }

  const textRefs = collected.textrefs.get(sourceTextId) || {
    mention: [],
    translation: [],
  };
  const textRefIdsByType = Array.isArray(textRefs)
    ? { mention: textRefs, translation: [] }
    : textRefs;
  const sortRefIds = refIds =>
    [...refIds].sort((a, b) => {
      const metaA = collected.texts.get(a);
      const metaB = collected.texts.get(b);
      const workA = collected.works.get(sourceWorkKey(metaA));
      const workB = collected.works.get(sourceWorkKey(metaB));
      const dateA = normalizeTimelineDate(workA.year);
      const dateB = normalizeTimelineDate(workB.year);
      if (dateA == null || dateB == null) {
        if (dateA == null && dateB != null) {
          return 1;
        }
        if (dateA != null && dateB == null) {
          return -1;
        }
        return a.localeCompare(b);
      }
      const dateComparison = compareNormalizedDate(dateA, dateB);
      return dateComparison === 0 ? a.localeCompare(b) : dateComparison;
    });

  const buildRefsArray = (refIds) =>
    sortRefIds(refIds)
    .filter((id) => {
      // Hvis en tekst har varianter som også henviser til denne,
      // vil vi kun vise den ældste variant.
      return primaryTextVariantId(id, collected) === id;
    })
    .map(id => buildEditionReference(collected.texts.get(id), collected));
  let refsArray = buildRefsArray(textRefIdsByType.mention || []);
  let translationsArray = buildRefsArray(textRefIdsByType.translation || []);

  const variantsArray = (resolve_variants(sourceTextId, collected) || [])
    .filter((id) => {
      // Skip self
      return id !== sourceTextId;
    })
    .map(id => {
      const variant = collected.texts.get(id);
      return {
        ...buildEditionReference(variant, collected),
        ...publicationFlagsForApi(variant),
      };
    });
  const relatedDateTexts = relatedTextsForDates(
    sourceTextId,
    textDates,
    collected
  );

  const foldername = Paths.textFolder(textId);
  const prev_next = resolve_prev_next(textId);

  const sourceNode = getChildByTagName(head, 'source');
  let source = null;
  let workSource = null;
  if (sourceNode != null) {
    const intervalError = pageIntervalError({
      filename: `fdirs/${sourcePoetId}/${sourceWorkId}.xml`,
      textId: sourceTextId,
      textSource: sourceNode,
    });
    if (intervalError != null) {
      throw new Error(intervalError);
    }
    const pageOnlyError = pageOnlySourceError({
      filename: `fdirs/${sourcePoetId}/${sourceWorkId}.xml`,
      textId: sourceTextId,
      textSource: sourceNode,
      workSources: sourceWork.sources,
    });
    if (pageOnlyError != null) {
      throw new Error(pageOnlyError);
    }
    const sourceReferenceId = safeGetAttr(sourceNode, 'in');
    const sourceId = sourceReferenceId ?? 'default';
    workSource = sourceWork.sources[sourceId] ?? null;
    if (sourceReferenceId != null && workSource == null) {
      throw new Error(
        `fdirs/${sourcePoetId}/${sourceWorkId}.xml ${sourceTextId} references undefined source.`,
      );
    }
    let pages = null;
    const pagesAttr = safeGetAttr(sourceNode, 'pages');
    const sourceReference = resolveSourceReference({
      sourceNode, inheritedSource: workSource, poets: collected.poets,
    });
    const sourceBookRef = sourceReference.source;
    const digitalUrl = resolveSourceDigitalUrlForText({
      sourceNode,
      sourceForText: workSource,
    });
    if (sourceBookRef == null && digitalUrl == null) {
      throw new Error(
        `fdirs/${sourcePoetId}/${sourceWorkId}.xml ${sourceTextId} references undefined source.`,
      );
    }
    const {
      facsimile,
      facsimilePoetId = sourcePoetId,
      facsimilePageCount,
      facsimilePagesOffset,
    } = resolveSourceFacsimileForText({
      sourceNode,
      sourceForText: workSource,
    });
    if (facsimile != null && facsimilePageCount == null) {
      throw new Error(
        `fdirs/${sourcePoetId}/${sourceWorkId}.xml is missing facsimile-pages-num in source.`
      );
    }
    let facsimilePages = safeGetAttr(sourceNode, 'facsimile-pages');
    if (
      facsimilePages == null &&
      facsimilePagesOffset != null &&
      pagesAttr != null
    ) {
      // Deduce facsimilePages from pages and facsimilePagesOffset.
      const pagesParts = pagesAttr.split(/-/).map((n) => parseInt(n));
      const o = facsimilePagesOffset;
      const pFrom = pagesParts[0];
      const pTo = pagesParts[1] || pFrom;
      facsimilePages = [pFrom + o, pTo + o];
    } else if (facsimilePages != null) {
      const pagesParts = facsimilePages.split(/-/).map((n) => parseInt(n));
      const pFrom = pagesParts[0];
      const pTo = pagesParts[1] || pFrom;
      facsimilePages = [pFrom, pTo];
    }
    if (facsimilePages != null) {
      if (facsimilePages[0] > facsimilePages[1]) {
        throw new Error(
          `fdirs/${sourcePoetId}/${sourceWorkId}.xml ${sourceTextId} sideangivelser har fra > til.`,
        );
      }
      if (
        facsimilePageCount != null &&
        facsimilePages[1] > facsimilePageCount
      ) {
        throw new Error(
          `fdirs/${sourcePoetId}/${sourceWorkId}.xml ${sourceTextId} sideangivelse ${facsimilePages[1]} rækker over antal facsimile-sider. Er facsimile-pages-num ${facsimilePageCount} korrekt?`,
        );
      }
    }
    source = {
      ...sourceReference,
      identifiers: getIdentifiers(sourceNode, identifierAllowlist.source),
      pages: pagesAttr,
      digitalUrl,
      facsimilePageCount,
      facsimile,
      facsimilePages,
      facsimilePoetId,
    };
  } else if (workSource != null) {
    // Dette er ikke nødvendigvis en fejl.
    console.log(
      `fdirs/${sourcePoetId}/${sourceWorkId}: teksten ${sourceTextId} mangler source.`
    );
  }
  let blocks = null;
  let has_footnotes = headingFootnoteCount > 0;
  let footnotes_count = headingFootnoteCount;
  let toc = null;
  if (textType === 'section') {
    // A linkable section with id
    if (title == null) {
      throw `fdirs/${sourcePoetId}/${sourceWorkId}: section ${sourceTextId} mangler title.`;
    }
    const content = getChildByTagName(text, 'content');
    toc = build_section_toc(content, sourcePoetId, collected.poets);
  } else {
    // prose or poem
    blocks = buildTextBlocks(text, collected, { workId: sourceWorkId, textId });
    for (const block of blocks) {
      const noteCount = block.lines.reduce((count, [line]) =>
        count + (line.match(/<footnote\b|<note\b/g) ?? []).length, 0);
      footnotes_count += noteCount;
      has_footnotes = has_footnotes === true || noteCount > 0;
    }
  }
  mkdirp.sync(foldername);
  const notes = get_notes(head, collected, {}, fragmentContext);
  const text_data = {
    poet,
    work,
    prev: prev_next.prev,
    next: prev_next.next,
    section_titles,
    text: {
      id: textId,
      ...publicationFlagsForApi(textMeta),
      identifiers: textMeta.identifiers ?? {},
      title: replaceDashes(titleText(title)),
      ...(title.title.indexOf('<') > -1 ?
        { title_html: htmlToXml(title.title, collected, true, {
          ...fragmentContext, blockType: 'title',
        }) }
      : {}),
      title_prefix: title.prefix,
      linktitle: replaceDashes(titleText(linktitle)),
      title_block: extractTitleBlock(head, collected, fragmentContext),
      subtitles,
      suptitles,
      ...(chapter == null ? {} : { chapter: { label: chapter.label, number: chapter.number } }),
      text_type: textType,
      ...(textMeta.parentTextId != null ? {
        parent_text_id: textMeta.parentTextId,
        parent_context: embeddedContext(text, collected.texts.get(textMeta.parentTextId)),
      } : {}),
      has_footnotes,
      footnotes_count,
      notes,
      source,
      keywords: keywordsArray || [],
      refs: refsArray,
      translations: translationsArray,
      variants: variantsArray,
      series: collected.series.get(sourceTextId),
      related_date_texts: relatedDateTexts,
      pictures: await get_pictures(
        head,
        `/images/${sourcePoetId}`,
        `fdirs/${sourcePoetId}/${sourceWorkId}.xml:${sourceTextId}`,
        collected,
      ),
      content_lang:
        safeGetAttr(text, 'lang') || collected.poets.get(sourcePoetId).lang,
      blocks,
      toc,
      placement: placement.type || 'canonical',
      canonical_id: placement.canonicalTextId || textId,
      indexable: placement.indexable !== false,
    },
  };
  writeJSON(Paths.textPath(textId), text_data);
  // Retain only the compact export record, so the dataset need not reread the
  // complete JSON document. Unchanged texts still use the on-disk API file.
  if (textMeta.indexable !== false) {
    collected.corpusTextRecords.set(
      textId,
      buildTextRecord(collected, textMeta, text_data),
    );
  }
  textBuildProgress?.increment();
};

const handle_work = async (work) => {
  const type = safeGetAttr(work, 'type');
  const poetId = safeGetAttr(work, 'author');
  const workId = safeGetAttr(work, 'id');
  let lines = [];

  const handle_section = async (section, resolve_prev_next, section_titles) => {
    let poems = [];
    let proses = [];
    let toc = [];

    for (const part of getChildren(section).filter(node =>
      tagName(section) !== 'body' || tagName(node) === 'text')) {
      const partName = tagName(part);
        if (partName === 'text') {
          const textId = safeGetAttr(part, 'id');
          const textAuthorId = resolveAuthorId(part, poetId);
          const anthologyText = isAnthologyText(textAuthorId, poetId);
          const head = getChildByTagName(part, 'head');
          const chapter = proseChapter(head);
          const firstline = extractTitle(head, 'firstline');
          const title =
            extractTitle(head, 'title') ?? chapter?.title ??
            firstline ??
            extractTitle(head, 'linktitle');
          const explicitIndexTitle = extractTitle(head, 'indextitle');
          const indextitle = explicitIndexTitle ?? title;
          const toctitle = extractTitle(head, 'toctitle') ?? chapter?.toc ?? title;
          if (indextitle == null) {
            throw `${textId} mangler førstelinje, indextitle, title og linktitle i ${poetId}/${workId}.xml`;
          }
          validateFirstlineMarkup(
            firstline,
            textId,
            `fdirs/${poetId}/${workId}.xml`
          );
          if (firstline != null && firstline.title.trim().length === 0) {
            throw `${textId} har blank førstelinje i ${poetId}/${workId}.xml`;
          }
          validateIndexTitleMarkup(
            stripTitleNotes(indextitle).title,
            textId,
            `${poetId}/${workId}.xml`,
          );
          if (toctitle == null) {
            throw `${textId} mangler toctitle, firstline, title og linktitle i ${poetId}/${workId}.xml`;
          }
          if (firstline != null) {
            // Kun digte skal indekseres
            lines.push({
              id: textId,
              work_id: workId,
              lang: collected.poets.get(poetId).lang,
              title: replaceDashes(titleText(indextitle)),
              firstline: replaceDashes(titleText(firstline)),
            });
          }
          toc.push({
            type: 'text',
            id: textId,
            title: htmlToXml(stripTitleNotes(toctitle).title),
            prefix: replaceDashes(toctitle.prefix),
          });
          if (anthologyText) {
            await handle_text(
              poetId, workId, part, partName, resolve_prev_next, section_titles,
              {
                sourceFiles: collected.texts.get(textId).sourceFiles,
              }
            );
          } else {
            await handle_text(
              poetId,
              workId,
              part,
              partName,
              resolve_prev_next,
              section_titles,
            );
          }
          const embeddedBody = getChildByTagName(part, 'body');
          if (embeddedBody != null) {
            await handle_section(embeddedBody, resolve_prev_next, [
              ...section_titles, { title: titleText(title), id: textId },
            ]);
          }
        } else if (partName === 'section') {
          const head = getChildByTagName(part, 'head');
          const level = parseInt(safeGetAttr(head, 'level') || '1');
          const sectionId = safeGetAttr(part, 'id');
          const title = extractTitle(head, 'title');
          const toctitle = extractTitle(head, 'toctitle') || title;
          if (toctitle == null) {
            throw `En section mangler toctitle eller title i ${poetId}/${workId}.xml`;
          }
          const linktitle =
            extractTitle(head, 'linktitle') || title || toctitle;
          const breadcrumbtitle =
            extractTitle(head, 'breadcrumbtitle') ?? linktitle;
          const breadcrumb = { title: titleText(breadcrumbtitle), id: sectionId };
          const subtoc = await handle_section(
            getChildByTagName(part, 'content'),
            resolve_prev_next,
            [...section_titles, breadcrumb],
          );
          toc.push({
            type: 'section',
            id: sectionId,
            level: level,
            title: htmlToXml(stripTitleNotes(toctitle).title),
            content: subtoc,
          });
          if (sectionId != null) {
            await handle_text(
              poetId,
              workId,
              part,
              partName,
              resolve_prev_next,
              section_titles,
            );
          }
        } else if (partName === 'prose') {
          const textId = safeGetAttr(part, 'id');
          const head = getChildByTagName(part, 'head');
          const title = extractTitle(head, 'title');
          const toctitle = extractTitle(head, 'toctitle') || title;
          if (toctitle == null) {
            throw `${textId} mangler title og toctitle i ${poetId}/${workId}.xml`;
          }
          toc.push({
            type: 'text',
            id: textId,
            title: htmlToXml(stripTitleNotes(toctitle).title),
            prefix: toctitle.prefix,
          });
          await handle_text(
            poetId,
            workId,
            part,
            partName,
            resolve_prev_next,
            section_titles,
          );
        }
    }
    return toc;
  };

  const workhead = getChildByTagName(work, 'workhead');
  const notes = get_notes(workhead, collected);
  const pictures = get_pictures(
    workhead,
    `/images/${poetId}`,
    `fdirs/${poetId}/${workId}`,
    collected,
  );

  const workbody = getChildByTagName(work, 'workbody');
  if (workbody == null) {
    return {
      lines: [],
      toc: [],
      notes: [],
      pictures: [],
    };
  }

  // Create function to resolve prev/next links in texts
  const resolve_prev_next = (function () {
    const items = getElementsByTagNames(workbody, ['text', 'section'])
      .filter((part) => safeGetAttr(part, 'id') != null)
      .map((part) => {
        const textId = safeGetAttr(part, 'id');
        const head = getChildByTagName(part, 'head');
        const title = titleText(extractTitle(head, 'title'));
        return { id: textId, title: title };
      });
    return (textId) => {
      const index = items.findIndex((x) => {
        return x.id === textId;
      });
      let prev = null,
        next = null;
      if (index < items.length - 1) {
        next = items[index + 1];
      }
      if (index > 0) {
        prev = items[index - 1];
      }
      return { prev, next };
    };
  })();

  const toc = await handle_section(workbody, resolve_prev_next, []);
  return { lines, toc, notes, pictures };
};

const validateWorkYear = (year, filename) => {
  if (year == null) {
    return;
  }
  if (year === '?') {
    throw new Error(`${filename} has unknown year marker in <year>.`);
  }
  const [, numericYear] = extractYear(year, null);
  if (numericYear == null) {
    throw new Error(`${filename} has invalid <year>: ${year}`);
  }
};

const textDatePattern = /^-?\d{3,4}(?:-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?)?$/;

const validateTextDate = (date, tagName, sourcePoetId, sourceWorkId, textId) => {
  const value = date == null ? null : date.trim();
  if (value == null || value.length === 0) {
    return;
  }
  if (tagName === 'written' && fullTextDatePattern.test(value) === false) {
    throw new Error(
      `fdirs/${sourcePoetId}/${sourceWorkId}.xml (${textId}) has imprecise <written> in <dates>: ${value}. Expected a full date YYYY-MM-DD.`
    );
  }
  if (textDatePattern.test(value) === false) {
    throw new Error(
      `fdirs/${sourcePoetId}/${sourceWorkId}.xml (${textId}) has invalid <${tagName}> in <dates>: ${value}. Expected YYYY, YYYY-MM or YYYY-MM-DD.`
    );
  }
};

const validateTextDates = (
  textDates,
  sourcePoetId,
  sourceWorkId,
  sourceTextId
) => {
  textDateEntries(textDates, ['published', 'written', 'performed', 'event']).forEach(({ type, date }) => {
    validateTextDate(
      date,
      type,
      sourcePoetId,
      sourceWorkId,
      sourceTextId
    );
  });
};

const removeWorkDates = (dates, poetId, workId) => {
  dates.forEach((items, date) => {
    const filtered = items.filter(
      item =>
        (item.sourcePoetId || item.poetId) !== poetId ||
        (item.sourceWorkId || item.workId) !== workId
    );
    if (filtered.length === 0) {
      dates.delete(date);
    } else {
      dates.set(date, filtered);
    }
  });
};

const sortCollectedDates = (dates) => {
  const sorted = new Map(
    Array.from(dates.entries()).sort(([dateA], [dateB]) =>
      dateA.localeCompare(dateB)
    )
  );
  sorted.forEach((items, date) => {
    sorted.set(
      date,
      items.sort((a, b) => {
        if (a.poetId !== b.poetId) {
          return a.poetId.localeCompare(b.poetId);
        }
        if (a.workId !== b.workId) {
          return a.workId.localeCompare(b.workId);
        }
        if (a.id !== b.id) {
          return a.id.localeCompare(b.id);
        }
        return a.dateType.localeCompare(b.dateType);
      })
    );
  });
  return sorted;
};

const relatedTextsForDates = (textId, textDates, collected) => {
  const variantIds = new Set(resolve_variants(textId, collected) || [textId]);
  variantIds.add(textId);

  const result = [];
  const seen = new Set();
  textDateEntries(textDates).forEach(({ type: dateType, date }) => {
    const items = collected.dates.get(date) || [];
    items.forEach((item) => {
      const itemVariantIds = resolve_variants(item.id, collected) || [item.id];
      const itemVariantKey = itemVariantIds[0];
      if (
        itemVariantIds.some((variantId) => variantIds.has(variantId)) ||
        seen.has(itemVariantKey)
      ) {
        return;
      }
      seen.add(itemVariantKey);
      result.push({
        date,
        dateType: item.dateType,
        id: item.id,
        title: item.title,
        firstline: item.firstline,
        poetId: item.poetId,
        poetName: poetName(collected.poets.get(item.poetId)),
        workId: item.workId,
      });
    });
  });
  return result;
};

// Constructs collected.works and collected.texts to
// be used for resolving <xref poem="">, etc.
const works_first_pass = (collected) => {
  const previousTexts = new Map(loadCachedJSON('collected.texts') ?? []);
  const texts =
    globalForceReload ?
      new Map()
    : new Map(previousTexts);
  const works =
    globalForceReload ?
      new Map()
    : new Map(loadCachedJSON('collected.works') || []);
  const dates = globalForceReload
    ? new Map()
    : new Map(loadCachedJSON('collected.dates') || []);
  const previousDates = structuredClone(dates);

  let found_changes = false;
  const anthologyCodeModified = isFileModified(
    'tools/build-static/parsing.js',
    'tools/build-static/text-dates.js', 'tools/build-static/series.js', 'tools/build-static/periodical.js',
    'tools/build-static.js',
    'tools/build-static/anthologies.js',
    'tools/build-static/edition-reference.js',
    'tools/build-static/source.js',
    'tools/build-static/work-metadata.js',
    'tools/build-static/xml.js',
    'tools/build-static/text-blocks.js', 'tools/build-static/embedded-text.js',
    'tools/libs/helpers.js',
  );
  const force_reload =
    texts.size === 0 ||
    works.size === 0 ||
    dates.size === 0 ||
    anthologyCodeModified;
  const progress = createProgressReporter('Indlæste værkfiler', 100);

  let parentIdsToFillIn = new Map(); // Bruges til nedenstående second-pass som klistrer parent-data på

  const changedWorksByPoet = new Map();
  const currentSourceWorkKeys = new Set();
  collected.workids.forEach((workIds, poetId) => {
    workIds.forEach(workId => {
      currentSourceWorkKeys.add(`${poetId}/${workId}`);
    });
  });
  const changedSourceWorkKeys = obsoleteSourceWorkKeys(
    works,
    currentSourceWorkKeys
  );
  changedSourceWorkKeys.forEach(key => {
    const [poetId, workId] = key.split('/');
    fs.rmSync(`public/api/${poetId}/${workId}.xml`, { force: true });
    fs.rmSync(`public/api/${poetId}/${workId}-toc.json`, { force: true });
  });
  collected.workids.forEach((workIds, poetId) => {
    const workFilenames = workIds.map(
      (workId) => `fdirs/${poetId}/${workId}.xml`,
    );
    const poetHasChangedWorks =
      collected.changedWorkPoetIds.has(poetId) ||
      isFileModified(...workFilenames) || force_reload;
    changedWorksByPoet.set(poetId, poetHasChangedWorks);
    if (poetHasChangedWorks === true) {
      workIds.forEach(workId => {
        changedSourceWorkKeys.add(`${poetId}/${workId}`);
      });
    }
  });
  changedSourceWorkKeys.forEach(key => {
    const [poetId, workId] = key.split('/');
    works.delete(key);
    removeWorkDates(dates, poetId, workId);
  });
  collected.changedSourceWorkKeys = changedSourceWorkKeys;
  removeTextsFromSourceWorks(texts, changedSourceWorkKeys);
  found_changes = changedSourceWorkKeys.size > 0;

  collected.workids.forEach((workIds, poetId) => {
    const poetHasChangedWorks = changedWorksByPoet.get(poetId);

    workIds.forEach((workId) => {
      const workFilename = `fdirs/${poetId}/${workId}.xml`;
      if (!fileExists(workFilename)) {
        return;
      }
      if (poetHasChangedWorks === false) {
        return;
      } else {
        found_changes = true;
      }

      let doc = loadXMLDoc(workFilename);
      const work = getElementByTagName(doc, 'kalliopework');
      // touch fdirs/zahle/1843.xml; npm run build-static
      if (safeGetAttr(work, 'id') !== workId) {
        throw new Error(`${workFilename} has wrong id in <kalliopework>`);
      }

      const parentId = safeGetAttr(work, 'parent');
      const head = getElementByTagName(work, 'workhead');
      const editionWorkSources = new Map((getChildrenByTagName(head, 'source') ?? []).map(sourceNode => [
        safeGetAttr(sourceNode, 'id') ?? 'default',
        resolveSourceReference({ sourceNode, poets: collected.poets }),
      ]));
      const workBody = getElementByTagName(work, 'workbody');
      const title = replaceDashes(safeGetText(head, 'title'));
      const toctitle = extractTitle(head, 'toctitle') || { title };
      const linktitle = replaceDashes(safeGetText(head, 'linktitle')) || title;
      const breadcrumbtitle = safeGetText(head, 'breadcrumbtitle') || title;
      const year = safeGetText(head, 'year');
      validateWorkYear(year, workFilename);
      const status = safeGetAttr(work, 'status');
      const type = safeGetAttr(work, 'type');
      const subtitles = extractSubtitles(head, 'subtitle', collected);
      const workDates = extractDates(head);
      // Sanity check
      if (safeGetAttr(work, 'author') !== poetId) {
        throw new Error(
          `fdirs/${poetId}/${workId}.xml has wrong author-attribute in <kalliopework>`,
        );
      }
      const workTexts = getElementsByTagNames(workBody, [
        'text',
        'section',
        'subwork',
      ]);
      const fullWorkId = `${poetId}/${workId}`;
      works.set(fullWorkId, {
        id: workId,
        poet_id: poetId,
        title,
        title_block: extractTitleBlock(head, collected),
      subtitles,
        toctitle,
        linktitle,
        breadcrumbtitle,
        year: year,
        ...(safeGetAttr(work, 'sort-order') == null ? {} : {
          sort_order: Number(safeGetAttr(work, 'sort-order')),
        }),
        status,
        type,
        has_content: workTexts.length > 0,
        published: workDates.published || year,
        sourceFiles: [
          `fdirs/${poetId}/info.xml`,
          workFilename,
        ],
        ...buildWorkSourceMetadata(work, collected.poets, workFilename),
      });

      if (parentId != null) {
        parentIdsToFillIn.set(fullWorkId, `${poetId}/${parentId}`);
      }

      workTexts.forEach((part, sourceOrder) => {
        const textId = safeGetAttr(part, 'id');
        if (tagName(part) === 'section' && textId == null) {
          return;
        }
        if (tagName(part) === 'subwork') {
          return;
        }
        if (tagName(part) === 'text') {
          const issues = embeddedTextIssues(part, workFilename);
          if (issues.length > 0) throw new Error(issues.join('\n'));
        }
        const head = getChildByTagName(part, 'head');
        const chapter = proseChapter(head);
        const firstline = extractTitle(head, 'firstline');
        const title = extractTitle(head, 'title') ?? chapter?.title;
        const linktitle = extractTitle(head, 'linktitle');
        const indextitle = extractTitle(head, 'indextitle');
        const titleElement = getChildByTagName(head, 'title');
        const indexTitleElement = getChildByTagName(head, 'indextitle');
        const firstlineElement = getChildByTagName(head, 'firstline');
        const aliases = parseAliases(safeGetAttr(part, 'aliases'));
        const textDates = extractDates(head);
        const textAuthorId = resolveAuthorId(part, poetId);
        const anthologyText = isAnthologyText(textAuthorId, poetId);

        if (anthologyText && collected.poets.get(textAuthorId) == null) {
          throw new Error(
            `${workFilename} ${textId} har en ukendt forfatter: ${textAuthorId}.`
          );
        }

        const { indexTitle, linkTitle } = effectiveTextTitles({
          firstline,
          title,
          indextitle,
          linktitle,
        });

        if (linkTitle == null) {
          throw new Error(
            `fdirs/${poetId}/${workId}.xml has ${tagName(
              part,
            )} ${textId} without title.`,
          );
        }
        const baseText = {
          id: textId,
          lang: safeGetAttr(part, 'lang'),
          ...(part.parentNode?.nodeName === 'body' && part.parentNode.parentNode?.nodeName === 'text'
            ? { parentTextId: safeGetAttr(part.parentNode.parentNode, 'id') } : {}),
          ...(tagName(part) === 'text' ? {
            ...extractPublicationFlags(part),
            ...seriesMetadata(part),
            ...(type === 'periodical' || type === 'newspaper' ? sectionIssue(part) : {}),
          } : {}),
          identifiers: getIdentifiers(head, identifierAllowlist.text),
          editionSource: resolveEditionSource({
            sourceNode: getChildByTagName(head, 'source'),
            workSources: editionWorkSources,
            poets: collected.poets,
          }),
          title: replaceDashes(titleText(linkTitle)),
          firstline: replaceDashes(titleText(firstline)),
          indexTitle: replaceDashes(titleText(indexTitle)),
          linkTitle: replaceDashes(titleText(linkTitle)),
          tocTitle: replaceDashes(
            stripTitleNotes(extractTitle(head, 'toctitle') ?? chapter?.toc ?? linkTitle).title
          ),
          tocPrefix: replaceDashes(
            (extractTitle(head, 'toctitle') ?? chapter?.toc ?? linkTitle).prefix
          ),
          aliases,
          type: tagName(part),
          ...(chapter == null ? {} : { numberedProse: true }),
          hasPoetry: getElementsByTagNames(part, ['poetry']).length > 0,
          hasProse: getElementsByTagNames(part, ['prose']).length > 0,
          skipIndex: safeGetAttr(part, 'skip-index') != null,
          forceTitleIndex:
            safeGetAttr(titleElement, 'force-index') != null ||
            safeGetAttr(indexTitleElement, 'force-index') != null,
          forceFirstlineIndex:
            safeGetAttr(firstlineElement, 'force-index') != null,
          dates: textDates,
          sourceOrder,
        };
        if (anthologyText) {
          const sourceFiles = [
            `fdirs/${textAuthorId}/info.xml`,
            `fdirs/${poetId}/info.xml`,
            workFilename,
          ];
          if (texts.has(textId)) {
            throw new Error(`${workFilename} har et dubleret tekst-id: ${textId}.`);
          }
          const text = {
            ...baseText,
            poetId: textAuthorId,
            workId,
            placement: 'canonical',
            sourcePoetId: poetId,
            sourceWorkId: workId,
            sourceTextId: textId,
            sourceFiles,
            indexable: true,
          };
          texts.set(textId, text);
          addTextDates(dates, text, textDates);
        } else {
          const text = {
            ...baseText,
            poetId,
            workId,
            sourceFiles: [`fdirs/${poetId}/info.xml`, workFilename],
            indexable: true,
          };
          texts.set(textId, text);
          addTextDates(dates, text, textDates);
        }
      });
      progress.increment();
    });
  });
  progress.finish();

  buildVirtualAnthologyWorks({ ...collected, works, texts });

  const textsByPoet = new Map();
  texts.forEach(text => {
    if (text.indexable === false) {
      return;
    }
    const poetTexts = textsByPoet.get(text.poetId) || [];
    poetTexts.push(text);
    textsByPoet.set(text.poetId, poetTexts);
  });
  collected.poets.forEach((poet, poetId) => {
    const poetTexts = textsByPoet.get(poetId) || [];
    poet.has_works =
      (collected.workids.get(poetId) || []).length > 0 ||
      works.has(`${poetId}/${ANTHOLOGY_WORK_ID}`);
    poet.has_poems = poetTexts.some(text => text.hasPoetry);
    poet.has_indexed_poems = poetTexts.some(
      text => text.hasPoetry && text.skipIndex !== true
    );
    poet.has_prose = poetTexts.some(text => text.hasProse);
    poet.has_texts = poet.has_poems || poet.has_prose;
    poet.has_anthology_texts = poetTexts.some(
      text => isAnthologyText(text.poetId, text.sourcePoetId)
    );
  });

  // Second-pass som resolver parentIds til fulde parent objekter
  Array.from(parentIdsToFillIn.keys()).forEach((fullWorkId) => {
    const parentId = parentIdsToFillIn.get(fullWorkId);
    const data = works.get(fullWorkId);
    data.parent = works.get(parentId);
    works.set(fullWorkId, data);
  });

  // A change in one issue can renumber a whole chain across work files.
  collected.series = buildSeries(texts);
  const previousSeries = new Map(loadCachedJSON('collected.series') ?? []);
  collected.changedSeriesIds = new Set();
  for (const id of new Set([...previousSeries.keys(), ...collected.series.keys()])) {
    if (JSON.stringify(previousSeries.get(id)) !== JSON.stringify(collected.series.get(id))) {
      collected.changedSeriesIds.add(id);
    }
  }
  sortCollectedDates(dates);
  collected.changedDateTextIds = changedDateTextIds(previousDates, dates);
  if (found_changes || anthologyCodeModified) {
    writeCachedJSON('collected.texts', Array.from(texts));
    writeCachedJSON('collected.works', Array.from(works));
    writeCachedJSON('collected.dates', Array.from(sortCollectedDates(dates)));
    writeCachedJSON('collected.poets', Array.from(collected.poets));
  }
  removeObsoleteTextFiles(previousTexts, texts);
  return { works, texts, textsByPoet, dates };
};

const works_second_pass = async (collected) => {
  const jobs = [];
  const textsBySourceWork = new Map();
  collected.texts.forEach(text => {
    const sourcePoetId = text.sourcePoetId || text.poetId;
    const sourceWorkId = text.sourceWorkId || text.workId;
    const key = `${sourcePoetId}/${sourceWorkId}`;
    const texts = textsBySourceWork.get(key) || [];
    texts.push(text);
    textsBySourceWork.set(key, texts);
  });

  collected.poets.forEach((poet, poetId) => {
    safeMkdir(`public/api/${poetId}`);
    collected.workids.get(poetId).forEach((workId) => {
      jobs.push({ poetId, workId });
    });
  });

  textBuildProgress = createProgressReporter('Skrev tekstfiler');
  try {
    await mapLimit(jobs, async ({ poetId, workId }) => {
      const filename = `fdirs/${poetId}/${workId}.xml`;
      if (!fileExists(filename)) {
        return;
      }
      const sourceFiles = new Set([
        'tools/build-static.js',
        'tools/build-static/anthologies.js',
        'tools/build-static/artwork.js',
        'tools/build-static/parsing.js',
        'tools/build-static/text-dates.js', 'tools/build-static/series.js', 'tools/build-static/periodical.js',
        'tools/build-static/source.js',
        'tools/build-static/edition-reference.js',
        'tools/build-static/textrefs.js',
        'tools/build-static/text-blocks.js',
        'tools/build-static/embedded-text.js',
        'tools/build-static/embedded-context.js',
        'tools/build-static/toc.js',
        'components/poetname-helpers.js',
        'common/source-reference.js',
        `fdirs/${poetId}/info.xml`,
        filename,
      ]);
      const sourceTexts = textsBySourceWork.get(`${poetId}/${workId}`) || [];
      sourceTexts.forEach((text) => {
        sourceFilesForText(text).forEach((sourceFile) =>
          sourceFiles.add(sourceFile)
        );
        editionSourceFilesForText(text.sourceTextId ?? text.id, collected).forEach(sourceFile =>
          sourceFiles.add(sourceFile)
        );
        referenceSourceFilesForText(text.sourceTextId ?? text.id, collected).forEach(sourceFile =>
          sourceFiles.add(sourceFile)
        );
      });
      const poetMetadataModified = sourceTexts.some(text =>
        collected.poetMetadataDirty?.has(text.poetId)
      );
      const sourceChanged = collected.changedSourceWorkKeys.has(`${poetId}/${workId}`);
      const relationsChanged = sourceTexts.some(text =>
        collected.changedSeriesIds.has(text.sourceTextId ?? text.id) ||
        collected.changedDateTextIds.has(text.sourceTextId ?? text.id)
      );
      const sourceFilesModified = isFileModified(...sourceFiles);
      if (sourceChanged === false && !poetMetadataModified && sourceFilesModified === false && relationsChanged === false) {
        return;
      }
      let doc = loadXMLDoc(filename);
      const work = getChildByTagName(doc, 'kalliopework');
      const data = collected.works.get(`${poetId}/${workId}`);
      collected_works.set(poetId + '-' + workId, data);

      // TODO: Make handle_work non-recursive by using a simple XPath
      // to select all the poems and prose texts.
      await handle_work(work); // Creates texts
      doc = null;
    });
    textBuildProgress.finish();
  } finally {
    textBuildProgress = null;
  }
};

const build_poet_works_json = (collected) => {
  const progress = createProgressReporter('Skrev works.json-filer', 100);
  collected.poets.forEach((poet, poetId) => {
    safeMkdir(`public/api/${poetId}`);

    const poetWorks = worksForPoet(collected, poetId);
    const workFilenames = Array.from(
      new Set(poetWorks.flatMap(work => work.sourceFiles || []))
    );
    if (
      !collected.poetMetadataDirty?.has(poetId) &&
      !isFileModified(
        'tools/build-static.js',
        'tools/build-static/anthologies.js',
        'tools/build-static/source.js',
        `fdirs/${poetId}/info.xml`,
        `fdirs/${poetId}/artwork.xml`,
        ...workFilenames,
      )
    ) {
      return;
    }

    let works = [];
    poetWorks.forEach(data => {
      const workId = data.id;
      const filename = `fdirs/${poetId}/${workId}.xml`;
      if (data.virtualType == null) {
        if (!fileExists(filename)) {
          return;
        }
        // Copy the xml-file into public to allow for xml download.
        fs.createReadStream(filename).pipe(
          fs.createWriteStream(`public/api/${poetId}/${workId}.xml`)
        );
      }
      if (data.parent != null) {
        return;
      }
      works.push(data);
    });

    let artwork = [];
    if (poet.has_artwork) {
      artwork = Array.from(collected.artwork.values()).filter(
        (a) => a.artistId === poetId,
      );
    }

    const objectToWrite = {
      poet,
      works,
      artwork,
    };
    const worksOutFilename = `public/api/${poetId}/works.json`;
    writeJSON(worksOutFilename, objectToWrite);
    progress.increment();
  });
  progress.finish();
};

const build_news = (collected) => {
  supportedLanguages.forEach((lang) => {
    const path = `content/news/${lang}.xml`;
    if (!isFileModified(path, 'tools/build-static/news.js')) {
      return;
    }
    const doc = loadXMLDoc(path);
    const items = getChildByTagName(doc, 'items');
    const list = buildLatestNews(items, lang, collected);
    const outfile = `public/api/news_${lang}.json`;
    writeJSON(outfile, list);
  });
};

const build_redirects_json = (collected) => {
  let redirects = {};
  buildTextAliasRedirects(redirects, collected.texts);
  supportedLanguages.forEach(lang => {
    redirects[`/${lang}/work/baudelaire/1869`] = `/${lang}/work/baudelaire/1868-1870-oeuvres-completes-4`;
    redirects[`/${lang}/work/aasen/1863`] = `/${lang}/work/aasen/1875`;
    for (const year of [1777, 1781, 1783, 1784]) {
      const workId = `${year}-musen-almanach`;
      redirects[`/${lang}/work/voss/${workId}`] = `/${lang}/work/antologierde/${workId}`;
    }
  });
  collected.keywords.forEach((keyword, keywordId) => {
    if (keyword.canonicalId != null) {
      supportedLanguages.forEach(lang => {
        redirects[`/${lang}/keyword/${keywordId}`] =
          `/${lang}/keyword/${keyword.canonicalId}`;
      });
    }
  });
  collected.poets.forEach((poet, poetId) => {
    if (!poet.has_works && !poet.has_artwork) {
      supportedLanguages.forEach((lang) => {
        redirects[`/${lang}/works/${poetId}`] = `/${lang}/bio/${poetId}`;
      });
    }
  });
  writeJSON('public/api/redirects.json', redirects);
};

const build_image_thumbnails = async () => {
  const verify = process.argv.includes('--verify-image-thumbnails') ||
    process.env.KALLIOPE_VERIFY_IMAGE_THUMBNAILS === 'true';
  return Promise.all([
    buildThumbnails('public/images', isFileModified, { verify }),
    buildThumbnails('public/kunst', isFileModified, { verify }),
  ]);
};

const main = async () => {
  safeMkdir(`public/api`);
  collected.museums = await b('build_museums', build_museums, collected);
  collected.workids = await b('buildPoetWorkIds', buildPoetWorkIds);
  collected.poets = await b(
    'build_poets_first_pass',
    build_poets_first_pass,
    collected,
  );
  const { works, texts, textsByPoet, dates } = await b(
    'works_first_pass',
    works_first_pass,
    collected,
  );
  collected.works = works;
  collected.texts = texts;
  collected.textsByPoet = textsByPoet;
  collected.dates = dates;
  await b('buildCollectionIndexes', buildCollectionIndexes, collected);
  collected.artwork = await b('build_artwork', build_artwork, collected);
  await b(
    'build_person_or_keyword_refs',
    build_person_or_keyword_refs,
    collected,
  );
  collected.poetMetadataDirty = await b(
    'build_poets_json',
    build_poets_json,
    collected,
  );
  await b(
    'mark_ref_destinations_dirty',
    mark_ref_destinations_dirty,
    collected,
  );
  // Make work listings available before the slower text-file generation.
  // Their metadata is complete after the work and poet first passes.
  await b('build_poet_works_json', build_poet_works_json, collected);
  await b(
    'build_poets_by_country_json',
    build_poets_by_country_json,
    collected,
  );
  await b(
    'build_literary_periods_json',
    build_literary_periods_json,
    collected
  );
  await b('build_museum_pages', build_museum_pages, collected);
  collected.variants = await b('build_variants', build_variants, collected);
  await b('build_mentions_json', build_mentions_json, collected);
  collected.textrefs = await b('build_textrefs', build_textrefs, collected);
  build_dict_first_pass(collected);
  collected.keywords = await b('build_keywords', build_keywords, collected);
  await b('publishMetadataXml', publishMetadataXml, collected.poets);
  await b('build_poet_lines_json', build_poet_lines_json, collected);
  await b('build_works_toc', build_works_toc, collected);
  await b('works_second_pass', works_second_pass, collected);
  collected.timeline = await b(
    'buildGlobalTimeline',
    buildGlobalTimeline,
    collected,
  );
  await b('build_bio_json', build_bio_json, collected);
  await b('build_news', build_news, collected);
  await b('build_about_pages', build_about_pages, collected);
  await b('build_global_lines_json', build_global_lines_json, collected);
  await b('build_dict_second_pass', build_dict_second_pass, collected);
  await b('build_todays_events_json', build_todays_events_json, collected);
  await b('build_redirects_json', build_redirects_json, collected);
  await b('build_sitemap_xml', build_sitemap_xml, collected);
  await b('build_anniversaries_ical', build_anniversaries_ical, collected);
  // Publish the discovery registry only after all text outputs are complete.
  writeCachedJSON('collected.series', Array.from(collected.series));
  // Commit file hashes last: interruption before that leaves inputs dirty.
  flushImageSizeCache();
  writeCachedJSON('poet-files', collected.poetFilesCache);
  refreshFilesModifiedCache();
  if (skipImageThumbnails) {
    console.log('Skipping image thumbnail build.');
  } else {
    await b('build_image_thumbnails', build_image_thumbnails);
  }
  await b('build_corpus_dataset', buildCorpusDataset, collected);
  collected.corpusTextRecords.clear();
  if (buildSqlite) {
    await b('update_sqlite_index', updateSqliteIndex, collected);
  }
  if (skipElasticsearch) {
    console.log('Skipping Elasticsearch update.');
  } else {
    await b('update_elasticsearch', update_elasticsearch, collected);
  }
  refreshFilesModifiedCache();
  flushImageSizeCache();
  if (showTimings) {
    print_benchmarking_results();
  }
};

main().catch(error => {
  console.error(`\nFEJL: ${error.message || error}`);
  process.exitCode = 1;
});
