import { renderToStaticMarkup } from 'react-dom/server';
import { workCrumbs } from '../../components/breadcrumbs.js';
import { loadTrackedWorkFiles } from '../../tools/libs/work-files.js';
import { parseWorkXml } from '../../tools/work-validation.js';
import { getChildByTagName } from '../../tools/build-static/xml.js';

it('shows each periodical and volume year once in the rendered breadcrumbs', () => {
  // The JSONL dataset omits breadcrumbtitle. Use the same fallback as build-static.
  const works = new Map();
  for (const { content } of loadTrackedWorkFiles()) {
    if (!content.includes('type="periodical"')) continue;
    const root = parseWorkXml(content).documentElement;
    if (root.getAttribute('type') !== 'periodical') continue;
    const head = getChildByTagName(root, 'workhead');
    const field = name => getChildByTagName(head, name)?.textContent.trim();
    const id = root.getAttribute('id');
    const poet_id = root.getAttribute('author');
    works.set(`${poet_id}/${id}`, {
      id, poet_id, type: 'periodical', year: field('year'),
      breadcrumbtitle: field('breadcrumbtitle') || field('title'),
      parentId: root.getAttribute('parent'),
    });
  }

  const issues = [];
  for (const [key, work] of works) {
    const parent = works.get(`${work.poet_id}/${work.parentId}`);
    const poet = { id: work.poet_id, country: 'dk' };
    const crumbs = workCrumbs('da', poet, { ...work, parent }).slice(parent ? -2 : -1);
    const trail = crumbs.map(crumb => renderToStaticMarkup(crumb.title).replace(/<[^>]+>/g, '')).join(' → ');
    const years = trail.match(/\b\d{4}(?:[-–]\d{2,4})?\b/g) ?? [];
    const normalized = years.map(year => year.replace('-', '–').replace(/^(\d\d)(\d\d)–(\d\d)$/, '$1$2–$1$3'));
    if (new Set(normalized).size !== normalized.length) issues.push(`${key}: ${trail}`);
  }
  expect(works.size).toBeGreaterThan(0);
  expect(issues).toEqual([]);
});
