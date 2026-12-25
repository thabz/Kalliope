import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { trackedWorkFilenames } from './libs/work-files.js';
import { parseWorkXml } from './work-validation.js';

export const copyrightReviews = (xml, year) => {
  if (xml.includes('<missing-text') === false) return [];
  const items = parseWorkXml(xml).getElementsByTagName('missing-text');
  return Array.from(items).flatMap(item => {
    const review = item.getAttribute('review-year');
    if (item.getAttribute('reason') !== 'copyright' || Number(review) > year) return [];
    return [[review ?? 'ukendt', item.getElementsByTagName('author')[0].textContent,
      item.getElementsByTagName('title')[0].textContent, '#' + item.getAttribute('issue')]];
  });
};

if (process.argv[1] != null && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const year = new Date().getFullYear();
  for (const file of trackedWorkFilenames()) {
    for (const row of copyrightReviews(readFileSync(file, 'utf8'), year)) {
      console.log([file, ...row].join('\t'));
    }
  }
}
