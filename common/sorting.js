const daDK = 'da-DK';

const localesByLang = {
  ar: 'ar',
  cs: 'cs',
  da: daDK,
  de: 'de',
  el: 'el',
  en: 'en-GB',
  es: 'es',
  fa: 'fa',
  fo: 'fo',
  fr: 'fr-FR',
  grc: 'el',
  he: 'he',
  hu: 'hu',
  is: 'is',
  it: 'it-IT',
  // ICU has no separate Latin or Occitan collation. Use standard Latin-script order.
  la: 'en',
  nl: 'nl',
  no: 'nb-NO',
  oc: 'en',
  pl: 'pl',
  ru: 'ru',
  sv: 'sv-SE',
  uk: 'uk',
  zh: 'zh',
};

const localesByCountry = {
  ancgr: 'el',
  ancrom: localesByLang.la,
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

export const hasSortingForLang = (lang) => Object.hasOwn(localesByLang, lang);
export const localeForLang = (lang) => hasSortingForLang(lang) ? localesByLang[lang] : daDK;
export const localeForCountry = (country) => localesByCountry[country] || daDK;

export const lineSectionTitleForLang = (line, lang) =>
  sectionLetter(line, localeForLang(lang));

// Málráðið's extended alphabet, https://malrad.fo/529. Each group shares
// a heading. ICU folds Á into A and sorts AA after Ø in Faroese.
const faroeseGroups = [
  'a aa à â ã', 'á', 'b', 'c ç č', 'd', 'ð', 'e é è ê ë ę', 'f', 'g', 'h',
  'i ì î ï', 'í', 'j', 'k', 'l ł', 'm', 'n ñ', 'o ò ô õ', 'ó', 'p', 'q',
  'r', 's ß ş š', 't', 'þ', 'u ù û ü', 'ú', 'v', 'w', 'x', 'y ÿ', 'ý',
  'z ž', 'æ ä', 'ø ö', 'å',
];
const faroeseLetters = new Map();
for (const group of faroeseGroups) {
  for (const letter of group.split(' ')) {
    faroeseLetters.set(letter, { heading: group[0].toUpperCase(), rank: faroeseLetters.size });
  }
}

const faroeseRanks = value => {
  const letters = value.normalize('NFC').toLowerCase().match(/aa|[^\p{P}\s]/gu) ?? [];
  return letters.map(letter =>
    faroeseLetters.get(letter)?.rank ?? faroeseLetters.size + letter.codePointAt(0)
  );
};

const compareFaroese = (left, right) => {
  const a = faroeseRanks(left);
  const b = faroeseRanks(right);
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return a.length - b.length;
};

export const sectionLetter = (line, locale) => {
  const lang = locale.split('-')[0];
  const first = line.normalize('NFC')[0];
  const initial = first.toUpperCase()[0];
  if (lang === 'fo') return faroeseLetters.get(first.toLowerCase())?.heading ?? initial;
  if (lang === 'da' || lang === 'nb') {
    if (/^aa/i.test(line)) return 'Å';
    if (initial === 'Ö') return 'Ø';
    if (initial === 'Ä') return 'Æ';
  }
  const base = initial.normalize('NFD')[0];
  if (initial === base) return initial;

  // Fold accents only when the alphabet treats both forms as the same letter.
  return initial.localeCompare(base, locale, { sensitivity: 'base' }) === 0
    ? base
    : initial;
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

export const poetsByBirthDateForCountry = (country) => {
  const byLastname = poetsByLastnameForCountry(country);
  return (a, b) => {
    const aStart = a.period?.born ?? a.period?.baptized;
    const bStart = b.period?.born ?? b.period?.baptized;
    if (a.period == null || b.period == null) {
      return byLastname(a, b);
    } else if (aStart == null || bStart == null) {
      return byLastname(a, b);
    } else {
      const a1 = aStart.date;
      const b1 = bStart.date;
      if (a1 === b1) {
        return byLastname(a, b);
      } else {
        return a1 < b1 ? -1 : 1;
      }
    }
  };
};

export const poetsByBirthDate = (a, b) => {
  const aStart = a.period?.born ?? a.period?.baptized;
  const bStart = b.period?.born ?? b.period?.baptized;
  if (a.period == null || b.period == null) {
    return poetsByLastname(a, b);
  } else if (aStart == null || bStart == null) {
    return poetsByLastname(a, b);
  } else {
    const a1 = aStart.date;
    const b1 = bStart.date;
    if (a1 === b1) {
      return poetsByLastname(a, b);
    } else {
      return a1 < b1 ? -1 : 1;
    }
  }
};

export const linesPairsByLine = (a, b) => {
  const a1 = a.sortBy;
  const b1 = b.sortBy;
  return a1.localeCompare(b1, daDK);
};

export const linesPairsByLineForLang = (lang) => {
  const locale = localeForLang(lang);
  const collator = new Intl.Collator(locale, lineCollatorOptions);
  const compare = lang === 'fo'
    ? (left, right) => {
        const order = compareFaroese(left, right);
        return order === 0 ? collator.compare(left, right) : order;
      }
    : collator.compare;
  return (a, b) => {
    const lineOrder = compare(a.sortBy, b.sortBy);
    if (lineOrder !== 0) {
      return lineOrder;
    }
    const alternativeOrder = compare(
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

export const sectionsByTitleForLocale = (locale) => {
  const collator = new Intl.Collator(locale);
  const unknown = title => title.startsWith('Ukendt') || title.startsWith('Unknown');
  return (a, b) => {
    const aUnknown = unknown(a.title);
    const bUnknown = unknown(b.title);
    if (aUnknown || bUnknown) return Number(aUnknown) - Number(bUnknown);
    return collator.compare(a.title, b.title);
  };
};

export const sectionsByTitle = sectionsByTitleForLocale(daDK);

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
