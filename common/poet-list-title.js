import { countries } from './commondata.js';
import { toTitleCase } from './strings.js';
import _ from './translations.js';

export const poetListTitle = (country, lang) => {
  if (country === 'dk') {
    return _('Digtere', lang);
  }
  if (country === 'un') {
    return _('Andre digtere', lang);
  }
  const adjective = countries.find(({ code }) => code === country).adjective[lang];
  return _('{Adjective} digtere', lang, {
    adjective,
    Adjective: toTitleCase(adjective),
  });
};
