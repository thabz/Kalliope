import { DOMParser } from '@xmldom/xmldom';
import { buildSeries, seriesMetadata } from '../tools/build-static/series.js';
import { periodicalReference, sectionIssue } from '../tools/build-static/periodical.js';

const parse = xml => new DOMParser().parseFromString(xml, 'text/xml').documentElement;
const texts = (...links) => new Map(links.map((seriesLinks, i) => [
  String(i), { type: 'text', title: 'Del ' + i, seriesLinks },
]));

it('orders mixed directions, accepts reciprocal links and omits unrelated texts', () => {
  const data = texts({ next: '2' }, { prev: '2' }, { prev: '0' }, {});
  data.get('0').sectionIssue = { number: '209' };
  const chain = buildSeries(data);
  expect(chain.size).toBe(3);
  expect(chain.get('2')).toEqual({
    part: 2, total: 3, prev: { id: '0', issue: '209' }, next: { id: '1', title: 'Del 1' },
  });
  expect(chain.get('0')).not.toHaveProperty('prev');
  expect(chain.get('1')).not.toHaveProperty('next');
  expect(buildSeries(texts({ next: '1' }, {})).get('1').prev.id).toBe('0');
});

it('rejects unknown targets, forks, merges and cycles', () => {
  expect(() => buildSeries(texts({ next: 'x' }))).toThrow(/Ukendt/);
  expect(() => buildSeries(texts({ next: '1' }, {}, { prev: '0' }))).toThrow(/Modstridende/);
  expect(() => buildSeries(texts({ next: '2' }, { next: '2' }, {}))).toThrow(/Modstridende/);
  expect(() => buildSeries(texts({ prev: '0' }))).toThrow(/Cirkel/);
  expect(() => buildSeries(texts({ next: '1' }, { next: '0' }))).toThrow(/Cirkel/);
  expect(() => seriesMetadata(parse('<text id="a" series-prev="b c"/>'))).toThrow();
});

it('uses the numbered enclosing section for both links and periodical references', () => {
  const part = parse(`<section><head><title>Nr. 190, 22. maj 1881.</title>
    <dates><published>1881-05-22</published></dates></head>
    <content><section><head><title>Digte</title></head><content>
    <text id="b" series-prev="a" series-next="c"/></content></section></content></section>`)
    .getElementsByTagName('text')[0];
  expect(seriesMetadata(part)).toEqual({ seriesLinks: { prev: 'a', next: 'c' } });
  const work = { type: 'periodical', parent: { title: 'Ude og Hjemme' } };
  const meta = sectionIssue(part);
  expect(periodicalReference(meta, work)).toEqual({
    title: 'Ude og Hjemme', details: 'Nr. 190, 22. maj 1881',
  });
  meta.editionSource = { bibliography: { issues: [{ number: '191', date: '1881-05-29' }] } };
  expect(periodicalReference(meta, work).details).toBe('Nr. 191, 29. maj 1881');
});
