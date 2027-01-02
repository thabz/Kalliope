import { resolveAuthorId } from './build-static/anthologies.js';

// Inspect the prose around references, never the title supplied by their target.
const linksIn = node => Array.from(node.getElementsByTagName('*')).filter(
  child => ['xref', 'a'].includes(child.tagName),
);

export const originalSearchIssue = text => {
  const searched = text.hasAttribute('original-not-found-on');
  if (searched) {
    const date = text.getAttribute('original-not-found-on');
    const parsed = new Date(date);
    if (!/^(?!0000)\d{4}-\d{2}-\d{2}$/u.test(date) || Number.isNaN(parsed.getTime()) ||
        parsed.toISOString().slice(0, 10) !== date) {
      return 'original-not-found-on kræver en gyldig dato i formatet YYYY-MM-DD.';
    }
  }
  const belongsToText = node => {
    let owner = node.parentNode;
    while (owner !== text && owner.tagName !== 'text') owner = owner.parentNode;
    return owner === text;
  };
  const notes = Array.from(text.getElementsByTagName('note')).filter(belongsToText);
  const unknown = notes.some(note => note.hasAttribute('unknown-original-by'));
  const bibliography = notes.some(note => note.getAttribute('type') === 'translation-source');
  const linked = Array.from(text.getElementsByTagName('xref')).some(
    link => link.getAttribute('type') === 'translation' && belongsToText(link),
  );
  if ([searched, unknown, bibliography, linked].filter(value => value === true).length > 1) {
    return 'Brug kun én af original-not-found-on, unknown-original-by, note type="translation-source" og xref type="translation".';
  }
  return null;
};

const normalize = value => value.normalize('NFC').toLocaleLowerCase('da').replace(/\s+/gu, ' ').trim();
const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');

export const collectTranslationNoteIssues = (filename, document, authorForText) => {
  const issues = [];
  for (const note of Array.from(document.getElementsByTagName('*')).filter(
    node => ['note', 'footnote'].includes(node.tagName),
  )) {
    const unknown = note.hasAttribute('unknown-original-by');
    const links = linksIn(note);
    const poemLinks = links.filter(link => link.hasAttribute('poem'));
    if (!unknown && poemLinks.length === 0) continue;
    let owner = note.parentNode;
    while (owner != null && owner.hasAttribute?.('id') !== true) owner = owner.parentNode;
    const location = `${filename}: ${owner?.getAttribute('id') ?? 'work'}: `;
    if (unknown) {
      if (note.hasChildNodes()) issues.push(`${location}en note med unknown-original-by skal være tom.`);
      continue;
    }
    const editorial = note.getAttribute('editorial') === 'true';
    const prose = note.cloneNode(true);
    for (const link of linksIn(prose).filter(link => link.hasAttribute('poem'))) link.parentNode.removeChild(link);
    if (/\p{L}/u.test(prose.textContent) === false && poemLinks.every(link => link.textContent.trim().length === 0)) {
      issues.push(`${location}digtlink i note mangler forklarende tekst.`);
      continue;
    }
    const translations = poemLinks.filter(link => link.getAttribute('type') === 'translation');
    if (translations.length > 0 && links.some(link => link.tagName !== 'xref' || link.hasAttribute('poem') === false)) {
      issues.push(`${location}kun <xref poem="..."/> må være klikbare i en forlægsnote; skriv digternavnet som almindelig tekst.`);
    }
    const sourceAuthor = resolveAuthorId(note.parentNode, null);
    const surroundingText = normalize(prose.textContent);
    let explanation = surroundingText;
    for (const link of poemLinks) {
      const isTranslation = link.getAttribute('type') === 'translation';
      if (!editorial && !isTranslation) continue;
      const author = authorForText(link.getAttribute('poem').split(',')[0]);
      if (author == null) {
        issues.push(`${location}kan ikke finde forfatter til digt ${link.getAttribute('poem')}.`);
        continue;
      }
      let namedAuthor = false;
      for (const name of author.names) {
        if (name.trim().length === 0) continue;
        const pattern = new RegExp(`(?<![\\p{L}])${escapeRegex(normalize(name))}(?:s|['’])?(?![\\p{L}])`, 'gu');
        if (pattern.test(surroundingText)) namedAuthor = true;
        if (isTranslation) explanation = explanation.replace(pattern, ' ');
      }
      if (editorial && author.anonymous !== true && author.id !== sourceAuthor && namedAuthor === false) {
        issues.push(`${location}note mangler digternavn (${author.noteName ?? author.names[0]}) ved ${link.getAttribute('poem')}.`);
      }
    }
    if (translations.length > 0 && (explanation.match(/\p{L}+/gu) ?? []).some(word => ['af', 'og', 's'].includes(word) === false) === false) {
      issues.push(`${location}forlægsnote mangler en forklaring af relationen.`);
    }
  }
  return issues;
};
