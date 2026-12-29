import { collectEditorialTitleIssues, collectLinkTargetIssues, parseWorkXml } from '../../tools/work-validation.js';

const inspect = xml => collectEditorialTitleIssues('work.xml', parseWorkXml(xml).documentElement);
const reason = '<!-- xref: Titlen citeres med førsteudgavens stavemåde. -->';

describe('linked titles in Kalliope notes', () => {
  it.each([
    '<note editorial="true"><xref poem="id" verses="3-5"/></note>',
    '<footnote editorial="true"><a work="a/b"><i>Bog</i> (1894)</a></footnote>',
    '<note editorial="true"><i><a work="a/b">Bog</a></i></note>',
    `<note editorial="true">${reason} <a poem="id">»Digt«</a></note>`,
    '<note><a poem="id"><i>Digt</i></a></note>',
    '<footnote><a work="a/b">Bog</a></footnote>',
    '<note editorial="true"><a person="p">Forfatter</a></note>',
  ])('allows %s', xml => {
    expect(inspect(xml)).toEqual([]);
  });

  it.each([
    '<a poem="id">»Digt«</a>',
    '<!-- xref: --><a poem="id">»Digt«</a>',
    `${reason}<a poem="id">Digt</a>`,
    `${reason}<a poem="id">»<i>Digt</i>«</a>`,
    `${reason}<a poem="id">»Digt«, vers 3</a>`,
    '»<xref poem="id"/>«',
    '<i><xref poem="id"/></i>',
    '<a work="a/b">Bog</a>',
    '<a href="https://kalliope.org/da/work/a/b">Bog</a>',
    '<a href="/da/text/id">Digt</a>',
  ])('rejects %s in editorial footnotes', link => {
    expect(inspect(`<footnote editorial="true">${link}</footnote>`)).toHaveLength(1);
  });
});

it.each([
  '<text id="id,42"/>', '<text id="id#page=42"/>', '<xref poem="id,2"/>',
  '<a poem="id" target-verses="5-3"/>', '<xref poem="id" verses="0"/>',
  '<xref poem="id" verses="1" target-verses="1"/>', '<a work="a/b" target-verses="3"/>',
  '<xref poem="id" verses="2"/>, vers 2',
])('rejects invalid targets in %s', xml => {
  const doc = parseWorkXml(`<note editorial="true">${xml}</note>`);
  expect(collectLinkTargetIssues('work.xml', doc)).toHaveLength(1);
});
