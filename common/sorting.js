import { personChronologyYear, knownLifeStart } from './floruit.js';
const daDK = 'da-DK';

const localesByLang = {
  da: daDK,
  de: 'de',
  en: 'en-GB',
  es: 'es',
  fa: 'fa',
  fr: 'fr-FR',
  it: 'it-IT',
  no: 'nb-NO',
  sv: 'sv-SE',
};

const localesByCountry = {
  ancgr: 'el',
  ancrom: 'la',
  de: 'de',
  dk: daDK,
  fr: 'fr-FR',
  es: 'es',
  gb: 'en-GB',
  is: 'is',
  it: 'it-IT',
  no: 'nb-NO',
  se: 'sv-SE',
  un: daDK,
  us: 'en-US',
};

const lineCollatorOptions = {
  ignorePunctuation: true,
};

export const localeForLang = (lang) => localesByLang[lang] || daDK;
export const localeForCountry = (country) => localesByCountry[country] || daDK;

export const lineSectionTitleForLang = (line, lang) => {
  if (lang === 'da' && line.indexOf('Aa') === 0) {
    return 'Å';
  }
  if (lang === 'da' && line.indexOf('Ö') === 0) {
    return 'Ø';
  }

  const normalizedLetter =
    lang === 'da'
      ? line[0]
      : line[0].normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return normalizedLetter.toUpperCase()[0];
};

const nvl = (x, v) => {
  return x == null ? v : x;
};

const poetLastnameSortKey = (poet) => {
  return nvl(
    poet.name.sortname,
    nvl(poet.name.lastname, '') + nvl(poet.name.firstname, '')
  );
};

export const poetsByLastname = (a, b) => {
  const ao = poetLastnameSortKey(a);
  const bo = poetLastnameSortKey(b);
  return ao.localeCompare(bo, daDK);
};

export const poetsByLastnameForCountry = (country) => {
  const locale = localeForCountry(country);
  return (a, b) => {
    const ao = poetLastnameSortKey(a);
    const bo = poetLastnameSortKey(b);
    return ao.localeCompare(bo, locale);
  };
};

const byPersonChronology = byLastname => (a, b) => {
  const aYear = personChronologyYear(a.period);
  const bYear = personChronologyYear(b.period);
  if (aYear == null && bYear == null) return byLastname(a, b);
  if (aYear == null) return 1;
  if (bYear == null) return -1;
  if (aYear !== bYear) return aYear - bYear;
  // Preserve the established within-year ordering for known life dates.
  const aDate = knownLifeStart(a.period)?.date ?? '';
  const bDate = knownLifeStart(b.period)?.date ?? '';
  return aDate.localeCompare(bDate) === 0 ? byLastname(a, b) : aDate.localeCompare(bDate);
};

export const poetsByBirthDateForCountry = country => byPersonChronology(poetsByLastnameForCountry(country));
export const poetsByBirthDate = byPersonChronology(poetsByLastname);

export const linesPairsByLine = (a, b) => {
  const a1 = a.sortBy;
  const b1 = b.sortBy;
  return a1.localeCompare(b1, daDK);
};

export const linesPairsByLineForLang = (lang) => {
  const locale = localeForLang(lang);
  const collator = new Intl.Collator(locale, lineCollatorOptions);
  return (a, b) => {
    const lineOrder = collator.compare(a.sortBy, b.sortBy);
    if (lineOrder !== 0) {
      return lineOrder;
    }
    const alternativeOrder = collator.compare(
      a.sortByAlternative ?? '',
      b.sortByAlternative ?? ''
    );
    if (alternativeOrder !== 0) {
      return alternativeOrder;
    }
    return collator.compare(a.id ?? '', b.id ?? '');
  };
};

export const keywordsByTitle = (a, b) => {
  return a.title.localeCompare(b.title, daDK);
};

export const dictItemsByTitle = (a, b) => {
  return a.title.localeCompare(b.title, daDK);
};

export function sectionsByTitle(a, b) {
  if (a.title.startsWith('Ukendt') || a.title.startsWith('Unknown')) {
    return 1;
  } else if (b.title.startsWith('Ukendt') || b.title.startsWith('Unknown')) {
    return -1;
  } else {
    return a.title.localeCompare(b.title, daDK);
  }
}

const poetYearSectionSortKey = (title) => {
  const match = title.match(/^(-?\d+) - (-?\d+)$/);
  if (match != null) {
    const intervalStart = parseInt(match[1], 10);
    return intervalStart === 25 ? -0.5 : intervalStart;
  }

  const bceMatch = title.match(/^(\d+) f\.Kr\. - (\d+) f\.Kr\.$/);
  if (bceMatch != null) {
    return -parseInt(bceMatch[1], 10);
  }

  return null;
};

export function poetYearSectionsByTitle(a, b) {
  if (a.title.startsWith('Ukendt') || a.title.startsWith('Unknown')) {
    return 1;
  } else if (b.title.startsWith('Ukendt') || b.title.startsWith('Unknown')) {
    return -1;
  }

  const aKey = poetYearSectionSortKey(a.title);
  const bKey = poetYearSectionSortKey(b.title);
  if (aKey != null && bKey != null) {
    return aKey - bKey;
  }
  return sectionsByTitle(a, b);
}
