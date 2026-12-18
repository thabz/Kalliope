import { publicationHeading } from '../tools/build-static/formatting.js';

const work = (title, year, bibliography) => ({ title, year, sources: { default: { bibliography } } });

test('viser forfatter frem for udgiver ved en forfatters bog', () => {
  expect(publicationHeading(work('Samlede Digte', '1898', {
    authors: [{ name: 'H. V. Kaalund' }], editors: [{ name: 'Otto Borchsenius' }],
  }))).toBe('H. V. Kaalund: Samlede Digte (1898)');
});

test.each([
  ['Evropæiske Digte', '1883', ['Alfred Ipsen'], 'Evropæiske Digte (1883), red. af Alfred Ipsen'],
  ['Ude og Hjemme, nr. 325', '1883', ['Otto Borchsenius', 'F. Hendriksen'], 'Ude og Hjemme, nr. 325 (1883), red. af Otto Borchsenius og F. Hendriksen'],
])('viser redaktører for %s', (title, year, names, expected) => {
  expect(publicationHeading(work(title, year, { editors: names.map(name => ({ name, type: 'editor' })) }))).toBe(expected);
});

test('bevarer udgiverrollen og håndterer manglende metadata', () => {
  expect(publicationHeading(work('Bog', '1900', { editors: [{ name: 'A' }] }))).toBe('Bog (1900), udg. af A');
  expect(publicationHeading({ title: 'Bog', year: '1900' })).toBe('Bog (1900)');
  expect(publicationHeading(work('Bog', '1900', { authors: [{ name: 'A' }, { name: 'B' }, { name: 'C' }] }))).toBe('A, B og C: Bog (1900)');
});
