import { isFileModified } from '../libs/caching.js';
import { facsimileOwner } from './source.js';
import { facsimileReference } from '../errata.js';
import {
  safeMkdir,
  writeJSON,
  htmlToXml,
  replaceDashes,
  fileExists,
} from '../libs/helpers.js';
import { collect_git_modified_dates } from './git.js';
import { mapLimit } from './concurrency.js';
import { createProgressReporter } from './progress.js';
import {
  proseChapter,
  extractTitle,
  get_notes,
  get_pictures,
  stripTitleNotes,
} from './parsing.js';
import { poetNameString } from '../../components/poetname-helpers.js';
import { publicationHeading } from './formatting.js';
import { sortWorks } from '../../common/worksort.js';
import {
  loadXMLDoc,
  getChildren,
  tagName,
  safeGetText,
  safeGetAttr,
  getChildByTagName,
  getChildrenByTagName,
} from './xml.js';
import {
  worksForPoet,
  textsForWork,
  resolveAuthorId,
} from './anthologies.js';

// Rekursiv function som bruges til at bygge værkers indholdsfortegnelse,
// men også del-indholdstegnelser til de linkbare sektioner som har en id.
const build_section_toc = (section, workAuthorId = null, poets = new Map()) => {
  let work = section;
  while (work != null && tagName(work) !== 'kalliopework') {
    work = work.parentNode;
  }
  const isAnthology = safeGetAttr(work, 'type') === 'anthology';
  let poems = [];
  let proses = [];
  let toc = [];

  (getChildren(section) ?? []).forEach((part) => {
    const partName = tagName(part);
    if (partName === 'missing-text') {
      toc.push({
        type: 'missing-text',
        reason: safeGetAttr(part, 'reason'),
        pages: safeGetAttr(part, 'pages'),
        title: safeGetText(part, 'title'),
        authorName: safeGetText(part, 'author'),
      });
    } else if (partName === 'text') {
      const textId = safeGetAttr(part, 'id');
      const head = getChildByTagName(part, 'head');
      const chapter = proseChapter(head);
      const firstline = extractTitle(head, 'firstline');
      const title =
        extractTitle(head, 'title') ??
        firstline ??
        extractTitle(head, 'linktitle');
      const toctitle = extractTitle(head, 'toctitle') ?? chapter?.toc ?? title;
      const authorId = resolveAuthorId(part, workAuthorId);
      const poet = poets.get(authorId);
      const authorName = poet?.name != null && poet.type !== 'collection' &&
        (isAnthology === true || authorId !== workAuthorId)
        ? poetNameString(poet)
        : '';
      const embeddedToc = build_section_toc(getChildByTagName(part, 'body'), workAuthorId, poets);
      toc.push({
        ...(authorName.length > 0 ? { authorName } : {}),
        type: 'text',
        id: textId,
        title: htmlToXml(stripTitleNotes(toctitle).title),
        prefix: replaceDashes(toctitle.prefix),
        ...(embeddedToc.length > 0 ? { content: embeddedToc } : {}),
      });
    } else if (partName === 'section') {
      const subtoc = build_section_toc(
        getChildByTagName(part, 'content'),
        workAuthorId,
        poets
      );
      const head = getChildByTagName(part, 'head');
      const level = parseInt(safeGetAttr(part, 'level') || '1');
      const sectionId = safeGetAttr(part, 'id');
      const title = extractTitle(head, 'title');
      const toctitle = extractTitle(head, 'toctitle') || title;
      toc.push({
        type: 'section',
        id: sectionId,
        level: level,
        title: htmlToXml(stripTitleNotes(toctitle).title),
        prefix: replaceDashes(toctitle.prefix),
        content: subtoc,
      });
    }
  });
  return toc;
};

const extract_subworks = (poetId, workbody, collected) => {
  return getChildrenByTagName(workbody, 'subwork').map((subworkNode) => {
    const subworkId = safeGetAttr(subworkNode, 'ref');
    const subwork = collected.works.get(`${poetId}/${subworkId}`);
    if (subwork == null) {
      throw `${poetId}/${subworkId}.xml refereret i hovedfil, men findes ikke. Kontrollér værkfilens placering og id.`;
    }
    return subwork;
  });
};

// Subworks follow their parent's explicit TOC order, independently of dates.
export const resolveWorkPaging = (collected, poetId, work, pageWorks, siblingCache = new Map()) => {
  let works = pageWorks;
  if (work.parent != null) {
    const parentKey = `${poetId}/${work.parent.id}`;
    if (siblingCache.has(parentKey) === false) {
      const doc = loadXMLDoc(`fdirs/${parentKey}.xml`);
      const parent = getChildByTagName(doc, 'kalliopework');
      siblingCache.set(parentKey, extract_subworks(
        poetId, getChildByTagName(parent, 'workbody'), collected
      ).filter(sibling => sibling.has_content === true));
    }
    works = siblingCache.get(parentKey);
  }
  const index = works.findIndex(candidate => candidate.id === work.id);
  return {
    prev: index > 0 ? works[index - 1] : null,
    next: index >= 0 && index < works.length - 1 ? works[index + 1] : null,
  };
};

const build_works_toc = async (collected) => {
  let modifiedDates = null;
  const getModifiedDates = () => {
    if (modifiedDates == null) {
      modifiedDates = collect_git_modified_dates();
    }
    return modifiedDates;
  };
  const progress = createProgressReporter('Skrev toc.json-filer', 100);

  const workFilesForPoet = (poetId) => {
    return Array.from(
      new Set(
        worksForPoet(collected, poetId).flatMap(work => [
          ...(work.sourceFiles ?? []),
          ...textsForWork(collected, poetId, work.id)
            .map(text => `fdirs/${text.poetId}/info.xml`),
        ])
      )
    ).filter(fileExists);
  };

  const worksForPaging = (poetId, poet) => {
    const works = worksForPoet(collected, poetId)
      .filter((work) => work != null && work.parent == null)
      .filter((work) => work.has_content);
    return sortWorks(poet, works);
  };

  // Returns {toc, subworks, notes, pictures}
  const extract_work_data = async (work) => {
    const type = safeGetAttr(work, 'type');
    const poetId = safeGetAttr(work, 'author');
    const workId = safeGetAttr(work, 'id');
    const parentId = safeGetAttr(work, 'parent');
    let lines = [];

    const workhead = getChildByTagName(work, 'workhead');
    const notes = get_notes(workhead, collected);
    const sources = getChildrenByTagName(workhead, 'source');
    const pageData = node => {
      const { source, interval, count, issue } = facsimileReference(node, sources);
      if (issue != null) throw new Error(`${poetId}/${workId}: ${node.nodeName} ${issue}`);
      const volume = getChildrenByTagName(source, 'volume')[0]?.textContent;
      return {
        ...(volume == null ? {} : { sourceVolume: volume }),
        ...facsimileOwner(source),
        facsimile: safeGetAttr(source, 'facsimile').replace(/\.pdf$/, ''),
        facsimilePages: interval,
        facsimilePageCount: count,
      };
    };
    const paratexts = Array.from(work.getElementsByTagName('paratext'), node => {
      const head = node.parentNode;
      const section = head.nodeName === 'head' && head.parentNode.nodeName === 'section';
      if (head !== workhead && section === false) {
        throw new Error(`${poetId}/${workId}: ugyldig placering af paratext`);
      }
      const title = safeGetText(getChildByTagName(head, 'title'))?.trim();
      if (title == null || title.length === 0) throw new Error(`${workId}: paratext mangler titel`);
      return {
        ...pageData(node),
        type: safeGetAttr(node, 'type'),
        lang: safeGetAttr(node, 'lang') ?? 'da',
        title,
        year: section ? null : safeGetText(getChildByTagName(head, 'year')),
        transcription: safeGetText(getChildByTagName(node, 'transcription')),
      };
    });
    const errata = getChildrenByTagName(workhead, 'errata')
      .filter(node => ['applied', 'reviewed'].includes(safeGetAttr(node, 'status')))
      .map(node => {
        return {
          ...pageData(node),
          ...(safeGetAttr(node, 'status') === 'reviewed' ? { status: 'reviewed' } : {}),
          pages: safeGetAttr(node, 'pages'),
        };
      });
    const pictures = await get_pictures(
      workhead,
      `/images/${poetId}`,
      `fdirs/${poetId}/${workId}`,
      collected
    );

    const workbody = getChildByTagName(work, 'workbody');
    if (workbody == null) {
      return {
        lines: [],
        toc: [],
        notes,
        errata,
        paratexts,
        pictures: [],
      };
    }
    let toc = build_section_toc(workbody, poetId, collected.poets);
    let subworks = extract_subworks(poetId, workbody, collected);
    return { lines, toc, subworks, notes, pictures, errata, paratexts };
  };

  const siblingCache = new Map();
  const poetData = new Map();
  const jobs = [];
  collected.poets.forEach((poet, poetId) => {
    safeMkdir(`public/api/${poetId}`);
    const workFilenames = workFilesForPoet(poetId);
    const poetWorksModified =
      isFileModified(
        'tools/build-static/toc.js',
        'tools/build-static/parsing.js',
        'components/poetname-helpers.js',
        'tools/build-static/source.js',
        'common/worksort.js',
        'tools/errata.js',
        'tools/build-static/anthologies.js',
        `fdirs/${poetId}/info.xml`,
        ...workFilenames
      ) || collected.poetMetadataDirty?.has(poetId);
    const pageWorks = worksForPaging(poetId, poet);
    poetData.set(poetId, { pageWorks, poet, poetWorksModified });
    worksForPoet(collected, poetId).forEach(work => {
      jobs.push({ poetId, workId: work.id, work });
    });
  });

  const results = await mapLimit(jobs, async ({ poetId, workId, work: workMeta }) => {
    const { pageWorks, poet, poetWorksModified } = poetData.get(poetId);
    if (workMeta.virtualType === 'anthology') {
      if (
        !poetWorksModified &&
        !isFileModified(
          'tools/build-static/toc.js',
          'tools/build-static/formatting.js',
          'common/worksort.js',
          'tools/errata.js',
          'tools/build-static/anthologies.js',
          ...workMeta.sourceFiles
        )
      ) {
        return;
      }
      const toc = workMeta.sections.map(section => ({
        type: 'section',
        id: null,
        level: 1,
        title: htmlToXml(publicationHeading(section.work)),
        content: section.texts.map(text => ({
          type: 'text',
          id: text.id,
          title: htmlToXml(text.tocTitle),
          prefix: text.tocPrefix,
        })),
      }));
      const { prev, next } = resolveWorkPaging(collected, poetId, workMeta, pageWorks, siblingCache);
      const modified = workMeta.sourceFiles
        .map(filename => getModifiedDates().get(filename))
        .filter(date => date != null)
        .sort()
        .pop();
      const tocFilename = `public/api/${poetId}/${workId}-toc.json`;
      writeJSON(tocFilename, {
        poet,
        toc,
        subworks: [],
        work: workMeta,
        notes: [],
        pictures: [],
        modified,
        prev,
        next,
      });
      progress.increment();
      return;
    }
    const filename = `fdirs/${poetId}/${workId}.xml`;
    if (!fileExists(filename)) {
      return;
    }
    if (!poetWorksModified && !isFileModified(filename)) {
      return;
    }
    let doc = loadXMLDoc(filename);
    const work = getChildByTagName(doc, 'kalliopework');
    const work_data = await extract_work_data(work);

    if (work_data) {
      const { prev, next } = resolveWorkPaging(collected, poetId, workMeta, pageWorks, siblingCache);
      const toc_file_data = {
        poet,
        toc: work_data.toc,
        subworks: work_data.subworks,
        work: collected.works.get(`${poetId}/${workId}`),
        notes: work_data.notes || [],
        paratexts: work_data.paratexts ?? [],
        errata: work_data.errata || [],
        pictures: work_data.pictures || [],
        modified: getModifiedDates().get(filename),
        prev,
        next,
      };
      const tocFilename = `public/api/${poetId}/${workId}-toc.json`;
      writeJSON(tocFilename, toc_file_data);
      progress.increment();
    }
    doc = null;
  });
  progress.finish();
  return results;
};

export {
  build_works_toc,
  build_section_toc,
};
