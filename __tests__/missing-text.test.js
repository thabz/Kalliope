import { copyrightReviews } from '../tools/review-copyright.js';
import { collectTextStructureIssues, parseWorkXml } from '../tools/work-validation.js';
import { build_section_toc as buildSectionToc } from '../tools/build-static/toc.js';

const item = '<missing-text reason="copyright" issue="42"><title>Efteraar</title><author id="a">A</author></missing-text>';
const xml = `<kalliopework status="incomplete"><workbody><section><head><title>Digte</title></head><content>${item}</content></section></workbody></kalliopework>`;

it('kræver incomplete og bygger kun en post i afsnittets indholdsfortegnelse', () => {
  const doc = parseWorkXml(xml);
  expect(collectTextStructureIssues('test', doc)).toEqual([]);
  const toc = buildSectionToc(doc.getElementsByTagName('workbody')[0]);
  expect(toc[0].content[0]).toMatchObject({ type: 'missing-text', authorName: 'A', title: 'Efteraar' });
  expect(toc[0].content[0]).not.toHaveProperty('id');
  doc.documentElement.setAttribute('status', 'complete');
  expect(collectTextStructureIssues('test', doc)).toHaveLength(1);
});

it('viser forfaldne og udaterede bidrag', () => {
  expect(copyrightReviews(xml, 2031)).toEqual([['ukendt', 'A', 'Efteraar', '#42']]);
  const dated = xml.replace('issue=', 'review-year="2032" issue=');
  expect(copyrightReviews(dated, 2031)).toEqual([]);
  expect(copyrightReviews(dated, 2032)).toHaveLength(1);
});
