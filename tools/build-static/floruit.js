import { getChildren, getChildrenByTagName, getChildByTagName, safeGetAttr } from './xml.js';
import { validateFloruit } from '../../common/floruit.js';

const booleanAttribute = (element, name) => {
  const value = safeGetAttr(element, name);
  if (value != null && value !== 'true' && value !== 'false') throw new Error(`Ugyldig floruit-${name}`);
  return value === 'true';
};

export const parseFloruit = periodElement => {
  const statements = (getChildrenByTagName(periodElement, 'floruit') ?? []).map(element => {
    const statement = {
      id: safeGetAttr(element, 'id'),
      preferred: booleanAttribute(element, 'preferred'),
      certainty: safeGetAttr(element, 'certainty') ?? 'certain',
      approximate: booleanAttribute(element, 'approximate'),
      wording: getChildByTagName(element, 'wording')?.textContent ?? '',
      sources: (getChildrenByTagName(element, 'source') ?? []).map(source => {
        const result = { href: safeGetAttr(source, 'href'), label: getChildByTagName(source, 'label')?.textContent ?? '' };
        for (const name of ['statement-id', 'property']) {
          const value = safeGetAttr(source, name);
          if (value != null) result[name.replace('-', '_')] = value;
        }
        const data = getChildByTagName(source, 'data');
        if (data != null) result.data = data.textContent;
        return result;
      }),
    };
    for (const child of getChildren(element) ?? []) {
      const key = child.tagName.replace('-', '_');
      if (['when', 'from', 'to', 'not_before', 'not_after'].includes(key) === true) {
        if (statement[key] != null || /^\d+$/.test(child.textContent.trim()) === false) throw new Error('Ugyldig eller gentaget floruit-tidsværdi');
        statement[key] = { value: Number(child.textContent.trim()), precision: safeGetAttr(child, 'precision'), era: safeGetAttr(child, 'era') };
      }
    }
    return statement;
  });
  return validateFloruit(statements);
};
