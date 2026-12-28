import { collectEditorialTitleIssues, parseWorkXml } from '../../tools/work-validation.js';

const inspect = xml => collectEditorialTitleIssues('work.xml', parseWorkXml(xml).documentElement);
const reason = '<!-- xref: Titlen citeres med førsteudgavens stavemåde. -->';

describe('linked titles in Kalliope notes', () => {
  it.each([
    '<note editorial="true"><xref poem="id,3-5"/>, vers 3–5</note>',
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
