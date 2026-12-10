import { parseDate } from './dates.js';

const dateKeys = ['when', 'from', 'to', 'not_before', 'not_after'];
const nonempty = value => typeof value === 'string' && value.trim().length > 0;

export const floruitBounds = point => {
  const { value, precision, era } = point;
  if (Number.isSafeInteger(value) === false || value < 1 ||
      ['year', 'decade', 'century'].includes(precision) === false ||
      ['bce', 'ce'].includes(era) === false ||
      (precision === 'decade' && value % 10 !== 0)) {
    throw new Error('Ugyldig floruit-tidsværdi');
  }
  const first = precision === 'century' ? (value - 1) * 100 + 1 : value;
  const last = precision === 'century' ? value * 100 : precision === 'decade' ? value + 9 : value;
  if (Number.isSafeInteger(last) === false) throw new Error('Floruit-årstal er for stort');
  return era === 'bce' ? [-last, -first] : [first, last];
};

export const validateFloruit = statements => {
  if (Array.isArray(statements) === false) throw new Error('Floruit skal være et array');
  const ids = new Set();
  for (const statement of statements) {
    if (nonempty(statement.id) === false || ids.has(statement.id) === true) throw new Error('Floruit kræver unikt id');
    ids.add(statement.id);
    if (typeof statement.preferred !== 'boolean' || typeof statement.approximate !== 'boolean' ||
        ['certain', 'probable', 'uncertain'].includes(statement.certainty) === false) throw new Error('Ugyldig floruit-usikkerhed');
    const families = [statement.when != null, statement.from != null || statement.to != null,
      statement.not_before != null || statement.not_after != null];
    if (families.filter(value => value === true).length !== 1) throw new Error('Floruit skal skelne when, from/to og not-before/not-after');
    for (const key of dateKeys) if (statement[key] != null) floruitBounds(statement[key]);
    for (const [start, end] of [['from', 'to'], ['not_before', 'not_after']]) {
      if (statement[start] != null && statement[end] != null &&
          floruitBounds(statement[start])[0] > floruitBounds(statement[end])[1]) throw new Error('Omvendt floruit-interval');
    }
    if (nonempty(statement.wording) === false || Array.isArray(statement.sources) === false || statement.sources.length === 0) {
      throw new Error('Floruit kræver oprindelig ordlyd og kilde');
    }
    for (const source of statement.sources) {
      let url;
      try { url = new URL(source.href); } catch { throw new Error('Floruit kræver offentlig kilde-URL'); }
      if (['http:', 'https:'].includes(url.protocol) === false || nonempty(source.label) === false) throw new Error('Ugyldig floruit-kilde');
      if (source.data != null) JSON.parse(source.data);
    }
  }
  const preferred = statements.filter(statement => statement.preferred === true).length;
  if (preferred > 1 || (statements.length > 1 && preferred !== 1)) throw new Error('Floruit kræver ét redaktionelt foretrukket udsagn');
  return statements;
};

export const preferredFloruit = period => {
  const statements = period?.floruit ?? [];
  return statements.find(statement => statement.preferred === true) ?? (statements.length === 1 ? statements[0] : null);
};

export const knownLifeStart = period => [period?.born, period?.baptized]
  .find(event => parseDate(event?.date)?.year != null) ?? null;

// This is an ordering key only. Never feed it into a person's lifetime.
export const personChronologyYear = period => {
  const lifeYear = parseDate(knownLifeStart(period)?.date)?.year;
  if (lifeYear != null) return lifeYear;
  const statement = preferredFloruit(period);
  if (statement == null) return null;
  const point = statement.when ?? statement.from ?? statement.not_before ?? statement.to ?? statement.not_after;
  return floruitBounds(point)[0];
};

const labels = {
  da: { active: 'virksom', probable: 'formentlig', uncertain: 'muligvis', circa: 'ca.', between: 'mellem', and: 'og', from: 'fra', to: 'til', after: 'tidligst', before: 'senest', century: n => `${n}. årh.`, decade: n => `${n}’erne`, bce: 'f.Kr.', ce: 'e.Kr.' },
  en: { active: 'active', probable: 'probably', uncertain: 'possibly', circa: 'c.', between: 'between', and: 'and', from: 'from', to: 'until', after: 'no earlier than', before: 'no later than', century: n => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({1:'st',2:'nd',3:'rd'}[n % 10] ?? 'th')} century`, decade: n => `${n}s`, bce: 'BC', ce: 'AD' },
  de: { active: 'tätig', probable: 'vermutlich', uncertain: 'möglicherweise', circa: 'ca.', between: 'zwischen', and: 'und', from: 'ab', to: 'bis', after: 'frühestens', before: 'spätestens', century: n => `${n}. Jh.`, decade: n => `${n}er Jahre`, bce: 'v. Chr.', ce: 'n. Chr.' },
  fr: { active: 'actif', probable: 'probablement', uncertain: 'peut-être', circa: 'vers', between: 'entre', and: 'et', from: 'à partir de', to: 'jusqu’à', after: 'au plus tôt', before: 'au plus tard', century: n => `${n}${n === 1 ? 'er' : 'e'} siècle`, decade: n => `années ${n}`, bce: 'av. J.-C.', ce: 'apr. J.-C.' },
};

export const formattedFloruitPoint = (point, lang = 'da') => {
  const text = labels[lang] ?? labels.da;
  const date = point.precision === 'year' ? String(point.value) : text[point.precision](point.value);
  return `${date} ${text[point.era]}`;
};

export const formattedFloruit = (statement, lang = 'da') => {
  if (statement == null) return null;
  const text = labels[lang] ?? labels.da;
  const format = point => formattedFloruitPoint(point, lang);
  let date;
  if (statement.when != null) date = format(statement.when);
  else if (statement.from != null || statement.to != null) {
    date = statement.from != null && statement.to != null
      ? `${format(statement.from)}–${format(statement.to)}`
      : statement.from != null ? `${text.from} ${format(statement.from)}` : `${text.to} ${format(statement.to)}`;
  } else {
    date = statement.not_before != null && statement.not_after != null
      ? `${text.between} ${format(statement.not_before)} ${text.and} ${format(statement.not_after)}`
      : statement.not_before != null ? `${text.after} ${format(statement.not_before)}` : `${text.before} ${format(statement.not_after)}`;
  }
  const qualifier = statement.certainty === 'certain' ? null : text[statement.certainty];
  const activity = statement.from != null || statement.to != null || qualifier == null ? text.active : null;
  return [activity, qualifier, statement.approximate === true ? text.circa : null, date].filter(part => part != null).join(' ');
};

export const floruitNamePeriod = (period, lang = 'da') => {
  if (knownLifeStart(period) != null || parseDate(period?.dead?.date)?.year != null) return null;
  const formatted = formattedFloruit(preferredFloruit(period), lang);
  return formatted == null ? null : `(${formatted})`;
};
