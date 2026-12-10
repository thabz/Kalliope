import {
  DOMParser,
  XMLSerializer,
  onWarningStopParsing,
} from '@xmldom/xmldom';
import { loadText } from '../libs/helpers.js';

const parseXMLFragment = xmlString => {
  return new DOMParser({
    onError: onWarningStopParsing,
  }).parseFromString(xmlString, 'text/xml');
};

const loadXMLDoc = filename => {
  const data = loadText(filename);
  if (data == null) {
    return null;
  }
  try {
    return parseXMLFragment(data);
  } catch (err) {
    console.log(`Problem with ${filename}`);
    throw err;
  }
};

const getElementsByTagName = (element, tagName) => {
  const result = [];
  if (element) {
    const list = element.getElementsByTagName(tagName);
    for (let i = 0; i < list.length; i++) {
      result.push(list[i]);
    }
  }
  return result;
};

// Ex. getElementsByTagNames(work, ['poem','section'])
const getElementsByTagNames = (element, tagNames) => {
  if (element) {
    const arrays = tagNames.map(tagName => {
      return getElementsByTagName(element, tagName);
    });
    // Flatten
    const merged = [].concat.apply([], arrays);
    return merged.sort(_sortBySourceOrder);
  } else {
    return [];
  }
};

const getElementByTagName = (element, childTag) => {
  if (element) {
    const items = getElementsByTagName(element, childTag);
    if (items.length > 0) {
      return items[0];
    } else {
      return null;
    }
  } else {
    return null;
  }
};

const getChildren = element => {
  if (element) {
    let result = [];
    for (let i = 0; i < element.childNodes.length; i++) {
      const child = element.childNodes[i];
      if (child.nodeType === 1 /* ELEMENT_NODE */) {
        result.push(child);
      }
    }
    return result.sort(_sortBySourceOrder);
  } else {
    return null;
  }
};

const getChildrenByTagName = (element, childTag) => {
  if (element) {
    return getChildren(element).filter(c => tagName(c) === childTag);
  } else {
    return null;
  }
};

const getChildByTagName = (element, childTag) => {
  const children = getChildrenByTagName(element, childTag);
  if (children != null && children.length > 0) {
    return children[0];
  } else {
    return null;
  }
};

const getChildrenByTagNames = (element, childTags) => {
  if (element) {
    return getChildren(element).filter(c => childTags.indexOf(tagName(c)) > -1);
  } else {
    return null;
  }
};

const safeGetText = (element, optionalTagName) => {
  if (element) {
    let e = element;
    if (optionalTagName) {
      e = getElementByTagName(element, optionalTagName);
    }
    if (e) {
      return e.textContent;
    }
  }
  return null;
};

const safeGetOuterXML = element => {
  if (element) {
    return new XMLSerializer().serializeToString(element);
  } else {
    return null;
  }
};

const safeGetInnerXML = element => {
  if (element == null) {
    return null;
  }
  const serializer = new XMLSerializer();
  return Array.from(element.childNodes)
    .map(child => serializer.serializeToString(child))
    .join('');
};

const identifierAllowlist = Object.freeze({
  text: ['wikidata', 'dgf-id', 'dv-id', 'ccf-id'],
  workhead: ['wikidata', 'dbc-work', 'openlibrary-work', 'dansklitteraturshistorie-lex-dk', 'runeberg-book'],
  source: ['wikidata', 'kb-alma', 'dbc-pid', 'openlibrary-edition'],
  picture: ['wikidata', 'smk', 'kid'],
  museum: ['wikidata'],
});

const safeGetInnerXMLWithout = (element, excludedTags) => {
  if (element == null) {
    return null;
  }
  const excluded = new Set(excludedTags);
  return Array.from(element.childNodes)
    .filter(child => child.nodeType !== 1 || !excluded.has(child.tagName))
    .map(child => new XMLSerializer().serializeToString(child))
    .join('');
};

const getIdentifiers = (element, allowedIds = ['wikidata']) => {
  const identifierContainers = getChildrenByTagName(element, 'identifiers') ?? [];
  if (identifierContainers.length > 1) {
    throw new Error(`<${element.tagName}> har flere <identifiers>.`);
  }
  const identifiersElement = identifierContainers[0];
  if (identifiersElement == null) {
    return {};
  }
  const allowed = new Set(allowedIds);
  const identifiers = {};
  for (const child of Array.from(identifiersElement.childNodes)) {
    if (child.nodeType !== 1) {
      continue;
    }
    if (!allowed.has(child.tagName)) {
      throw new Error(
        `<${element.tagName}> har en ikke-tilladt identifikator <${child.tagName}>.`,
      );
    }
    const value = child.textContent.trim();
    if (['dgf-id', 'dv-id', 'ccf-id'].includes(child.tagName) === true) {
      if (
        value !== child.textContent ||
        /^[1-9][0-9]*$/.test(value) !== true ||
        Array.from(child.childNodes).some(node => node.nodeType === 1)
      ) {
        throw new Error(`<${child.tagName}> skal være et normaliseret positivt heltal.`);
      }
      const entry = { value };
      for (const attribute of Array.from(child.attributes)) {
        if (
          (child.tagName === 'ccf-id'
            ? ['variant', 'witness', 'appendix', 'part']
            : ['variant', 'witness', 'appendix']).includes(attribute.name) !== true ||
          attribute.value.length === 0 ||
          /\s/u.test(attribute.value) === true
        ) {
          throw new Error(`<${child.tagName}> har en ugyldig attribut ${attribute.name}.`);
        }
        entry[attribute.name] = attribute.value;
      }
      const entries = identifiers[child.tagName] ?? [];
      if (entries.some(item => item.value === value)) {
        throw new Error(`<${child.tagName}> gentager nummeret ${value} på samme tekst.`);
      }
      entries.push(entry);
      identifiers[child.tagName] = entries;
    } else if (value.length > 0) {
      identifiers[child.tagName] = value;
    }
  }
  return identifiers;
};

const safeGetAttr = (element, attrName) => {
  if (element && element.hasAttribute(attrName)) {
    return element.getAttribute(attrName);
  } else {
    return null;
  }
};

const tagName = element => {
  return element.tagName;
};

const safeTrim = str => {
  return str == null ? null : str.trim();
};

const _sortBySourceOrder = (a, b) => {
  if (a.lineNumber === b.lineNumber) {
    return a.columnNumber > b.columnNumber ? 1 : -1;
  } else {
    return a.lineNumber > b.lineNumber ? 1 : -1;
  }
};

export {
  parseXMLFragment,
  loadXMLDoc,
  safeGetText,
  safeGetAttr,
  safeTrim,
  getElementByTagName,
  getElementsByTagName,
  getElementsByTagNames,
  getChildren,
  getChildByTagName,
  getChildrenByTagName,
  getChildrenByTagNames,
  tagName,
  safeGetOuterXML,
  safeGetInnerXML,
  safeGetInnerXMLWithout,
  getIdentifiers,
  identifierAllowlist,
};
