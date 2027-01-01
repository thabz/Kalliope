import { sourceWorkKey } from './work-cache.js';
import fs from 'fs';
import { countries } from '../../common/commondata.js';
import { flagMap } from '../../common/flags.js';
import { catalogFilename, literaryPeriods } from './literary-periods.js';
import {
  isFileModified,
  loadCachedJSON,
  writeCachedJSON,
  force_reload as globalForceReload,
} from '../libs/caching.js';
import {
  fileExists,
  safeMkdir,
  writeJSON,
  resizeImage,
} from '../libs/helpers.js';
import {
  loadXMLDoc,
  safeGetText,
  safeGetAttr,
  getChildByTagName,
  getChildrenByTagName,
  getElementsByTagName,
} from './xml.js';
import { hasExternalIdentifiers } from './external-identifiers.js';
import { worksForPoet } from './anthologies.js';

const knownPoetCountries = new Set(countries.map(({ code }) => code));

const knownPoetLanguages = new Set([
  'da',
  'sv',
  'no',
  'en',
  'de',
  'fr',
  'la',
  'grc',
  'el',
  'fa',
  'ar',
  'es',
  'nl',
  'is',
  'fo',
  'cs',
  'pl',
  'hu',
  'ru',
  'uk',
  'zh',
  'un',
  'it',
]);

const isKnownPoetLanguage = lang => knownPoetLanguages.has(lang);

export const parsePoetNationality = (id, country, nationality) => {
  if (country === 'un' && nationality == null) {
    throw new Error(`${id} mangler nationality ved country="un"`);
  }
  if (nationality != null && flagMap[nationality] == null) {
    throw new Error(`${id} har ukendt nationalitet: ${nationality}`);
  }
  return nationality;
};

const createPoetSquareThumb = async (poetId, squareSource, forceRebuild) => {
  const path = `public/images/${poetId}/${squareSource}`;
  const destFolder = `public/generated/images/${poetId}/social`;
  const jpegPath = `${destFolder}/${poetId}.jpg`;
  const sourceModified = isFileModified(path);
  if (forceRebuild === true || sourceModified === true || fileExists(jpegPath) === false) {
    safeMkdir(destFolder);
    await resizeImage(path, jpegPath, 600, { fit: 'cover', quality: 82 });
  }
  return `/generated/images/${poetId}/social/${poetId}.jpg`;
};

let _all_poet_ids = null;
const all_poet_ids = () => {
  if (!_all_poet_ids) {
    _all_poet_ids = fs.readdirSync('fdirs').filter(p => p.indexOf('.') === -1);
  }
  return _all_poet_ids;
};

const parseLiteraryPeriods = (id, country, value) => {
  if (value == null || value.trim() === '') {
    return [];
  }
  const periods = value
    .split(',')
    .map(period => period.trim())
    .filter(period => period !== '');
  periods.forEach(period => {
    if (literaryPeriods.idMap.has(period) === false) {
      throw `${id} har ukendt litterær periode: ${period}`;
    }
    const definition = literaryPeriods.idMap.get(period);
    if (definition.countries.includes(country) === false) {
      throw `${id} har lokal litterær periode uden for landeområdet: ${period}`;
    }
  });
  return periods;
};

const literaryPeriodForApi = period => ({
  id: period.id,
  countries: period.countries,
  title: period.title,
});

const build_poets_first_pass = async collected => {
  // Returns {has_poems: bool, has_prose: bool,
  //  has_texts: bool, has_works: bool}
  const hasTexts = (poetId, workIds) => {
    const has_works = workIds.length > 0;
    let has_poems = false;
    let has_prose = false;
    while ((has_poems == false || has_prose == false) && workIds.length > 0) {
      const workId = workIds.pop();
      let doc = loadXMLDoc(`fdirs/${poetId}/${workId}.xml`);
      if (doc == null) {
        throw `fdirs/${poetId}/${workId}.xml kan ikke parses.`;
      }
      if (!has_poems) {
        has_poems = getElementsByTagName(doc, 'poetry').length > 0;
      }
      if (!has_prose) {
        has_prose = getElementsByTagName(doc, 'prose').length > 0;
      }
    }
    // has_poems = !!has_poems;
    // has_prose = !!has_prose;
    const has_texts = has_poems || has_prose;
    return {
      has_poems,
      has_prose,
      has_texts,
      has_works,
    };
  };

  let collected_poets = globalForceReload
    ? new Map()
    : new Map(loadCachedJSON('collected.poets') || []);
  const poetIds = new Set(all_poet_ids());
  let found_changes = false;
  for (const id of collected_poets.keys()) {
    if (poetIds.has(id) === false) {
      collected_poets.delete(id);
      found_changes = true;
    }
  }
  const force_reload = collected_poets.size === 0;
  for (const id of poetIds) {
    const infoFilename = `fdirs/${id}/info.xml`;
    if (!fs.existsSync(infoFilename)) {
      throw new Error(`Missing info.xml in fdirs/${id}.`);
    }
    const relevantFiles = [
      'tools/build-static/poets.js',
      infoFilename,
      catalogFilename,
      `fdirs/${id}/bibliography-primary.xml`,
      `fdirs/${id}/bibliography-secondary.xml`,
      `fdirs/${id}/artwork.xml`,
      `fdirs/${id}/portraits.xml`,
      `fdirs/${id}/bio.xml`,
      `fdirs/${id}/events.xml`,
    ];
    const relevantFilesModified = isFileModified(...relevantFiles);
    const worksModified = collected.changedWorkPoetIds?.has(id) === true;

    // Refresh the generated image even when cached person metadata is unchanged.
    // Editing a crop does not require an accompanying portraits.xml change.
    const portraitsFilename = `fdirs/${id}/portraits.xml`;
    const hasPortraits = fileExists(portraitsFilename);
    let squarePortrait = null;
    if (hasPortraits === true) {
      const portraitsDoc = loadXMLDoc(portraitsFilename);
      const squareSource = getElementsByTagName(portraitsDoc, 'picture')
        .map(picture => safeGetAttr(picture, 'square-src'))
        .find(source => source != null);
      if (squareSource != null) {
        squarePortrait = await createPoetSquareThumb(id, squareSource,
          globalForceReload === true ||
          isFileModified(portraitsFilename, 'tools/build-static/poets.js'));
      }
    }
    if (force_reload === false && relevantFilesModified === false && worksModified === false) {
      continue;
    }
    found_changes = true;
    const doc = loadXMLDoc(infoFilename);
    const p = getChildByTagName(doc, 'person');
    const country = safeGetAttr(p, 'country');
    const nationality = parsePoetNationality(id, country, safeGetAttr(p, 'nationality'));
    const lang = safeGetAttr(p, 'lang');
    const type = safeGetAttr(p, 'type');
    const nameE = getChildByTagName(p, 'name');
    const periodE = getChildByTagName(p, 'period');
    const literary_periods = parseLiteraryPeriods(
      id,
      country,
      safeGetText(p, 'literary-periods')
    );
    if (knownPoetCountries.has(country) === false) {
      throw `${id} har ukendt land: ${country}`;
    }
    if (!isKnownPoetLanguage(lang)) {
      throw `${id} har ukendt sprog: ${lang}`;
    }

    const firstname = safeGetText(nameE, 'firstname');
    const lastname = safeGetText(nameE, 'lastname');
    const fullname = safeGetText(nameE, 'fullname');
    const pseudonyms = getChildrenByTagName(nameE, 'pseudonym')
      .map(element => element.textContent.trim())
      .filter(name => name.length > 0);
    const pseudonym = pseudonyms.length > 0 ? pseudonyms.join(', ') : null;
    const christened = safeGetText(nameE, 'christened');
    const realname = safeGetText(nameE, 'realname');
    const sortname = safeGetText(nameE, 'sortname');

    let period = {};
    if (periodE) {
      const bornE = getChildByTagName(periodE, 'born');
      const baptizedE = getChildByTagName(periodE, 'baptized');
      const deadE = getChildByTagName(periodE, 'dead');
      const coronationE = getChildByTagName(periodE, 'coronation');
      if (bornE) {
        period.born = {
          date: safeGetText(bornE, 'date'),
          place: safeGetText(bornE, 'place'),
          inon: safeGetAttr(getChildByTagName(bornE, 'place'), 'inon') || 'in',
        };
      }
      if (baptizedE) {
        period.baptized = {
          date: safeGetText(baptizedE, 'date'),
          place: safeGetText(baptizedE, 'place'),
          inon:
            safeGetAttr(getChildByTagName(baptizedE, 'place'), 'inon') ||
            'in',
        };
      }
      if (deadE) {
        period.dead = {
          date: safeGetText(deadE, 'date'),
          place: safeGetText(deadE, 'place'),
          inon: safeGetAttr(getChildByTagName(deadE, 'place'), 'inon') || 'in',
        };
      }
      if (coronationE) {
        period.coronation = {
          date: safeGetText(coronationE, 'date'),
          place: safeGetText(coronationE, 'place'),
          inon:
            safeGetAttr(getChildByTagName(coronationE, 'place'), 'inon') ||
            'in',
        };
      }
    }
    if (
      (period.born == null && period.baptized == null) ||
      period.dead == null
    ) {
      period = null;
    }

    const worksArray = [...(collected.workids.get(id) ?? [])];
    const has = hasTexts(id, worksArray);
    const poet = {
      id,
      country,
      ...(nationality == null ? {} : { nationality }),
      lang,
      type,
      square_portrait: squarePortrait,
      name: {
        firstname,
        lastname,
        fullname,
        pseudonym,
        christened,
        realname,
        sortname,
      },
      period,
      literary_periods,
      has_portraits: hasPortraits,
      has_square_portrait: squarePortrait != null,
      has_works: has.has_works,
      has_poems: has.has_poems,
      has_indexed_poems: has.has_poems,
      has_prose: has.has_prose,
      has_texts: has.has_texts,
      has_artwork: fs.existsSync(`fdirs/${id}/artwork.xml`),
      has_biography:
        fs.existsSync(`fdirs/${id}/bio.xml`) ||
        fs.existsSync(`fdirs/${id}/events.xml`) ||
        (period != null &&
          (period.born != null || period.baptized != null) &&
          period.dead != null &&
          (period.born ?? period.baptized).date !== '?' &&
          period.dead.date !== '?'),
    };
    collected_poets.set(id, poet);
  }
  if (found_changes) {
    writeCachedJSON('collected.poets', Array.from(collected_poets));
  }
  return collected_poets;
};

export const poetDebuts = (texts, works) => texts
  .filter(text => text.debut === true)
  .map(text => {
    const work = works.get(sourceWorkKey(text));
    return {
      id: text.id,
      title: text.title,
      date: text.dates?.published ?? work?.published ?? work?.year ?? null,
    };
  });

const build_poets_json = collected => {
  const poetMetadataDirty = new Set(collected.changedWorkPoetIds ?? []);
  const parserModified = isFileModified('tools/build-static/poets.js');
  collected.poets.forEach((poet, id) => {
    if (parserModified === true) {
      poetMetadataDirty.add(id);
    }
    const debuts = poetDebuts(collected.textsByPoet?.get(id) ?? [], collected.works);
    if (JSON.stringify(debuts) !== JSON.stringify(poet.debuts ?? [])) {
      if (debuts.length > 0) poet.debuts = debuts;
      else delete poet.debuts;
      poetMetadataDirty.add(id);
    }
    const mentions = collected.person_or_keyword_refs.get(id);
    const has_mentions =
      (mentions != null &&
        (mentions.mention.length > 0 || mentions.translation.length > 0)) ||
      fileExists(`fdirs/${id}/bibliography-primary.xml`) ||
      fileExists(`fdirs/${id}/bibliography-secondary.xml`) ||
      hasExternalIdentifiers(id, 'reference');
    const mentionsChanged = has_mentions !== poet.has_mentions;
    if (mentionsChanged) {
      poet.has_mentions = has_mentions;
      poetMetadataDirty.add(id);
      collected.poets.set(id, poet);
    }
    const sourceFiles = Array.from(
      new Set(
        worksForPoet(collected, id).flatMap(work => work.sourceFiles || [])
      )
    );
    const outputFilename = `public/api/${poet.id}.json`;
    if (
      mentionsChanged ||
      poetMetadataDirty.has(id) ||
      !fileExists(outputFilename) ||
      isFileModified(
        'tools/build-static.js',
        'tools/build-static/anthologies.js',
        `fdirs/${id}/info.xml`,
        ...sourceFiles
      )
    ) {
      writeJSON(outputFilename, poet);
    }
  });
  writeCachedJSON('collected.poets', Array.from(collected.poets));
  return poetMetadataDirty;
};

const build_poets_by_country_json = collected => {
  let poetsByCountry = new Map();
  let hasChangesByCountry = new Map();
  collected.poets.forEach(poet => {
    let list = poetsByCountry.get(poet.country) || [];
    list.push(poet);
    poetsByCountry.set(poet.country, list);
  });
  poetsByCountry.forEach((poets, country) => {
    const sorted = poets.sort((a, b) => {
      return a.id < b.id ? -1 : 1;
    });
    const data = {
      poets: sorted,
    };
    writeJSON(`public/api/poets-${country}.json`, data);
  });
};

const build_literary_periods_json = () => {
  const periods = literaryPeriods.sorted.map(literaryPeriodForApi);
  writeJSON('public/api/literary-periods.json', { periods });
};

export {
  all_poet_ids,
  build_poets_json,
  build_poets_first_pass,
  build_poets_by_country_json,
  build_literary_periods_json,
  isKnownPoetLanguage,
  literaryPeriodForApi,
  parseLiteraryPeriods,
};
