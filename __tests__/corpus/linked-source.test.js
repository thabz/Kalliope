import { collectLinkedSourceIssues, sourceUrlLookup } from '../../tools/linked-source-validation.js';
import { parseWorkXml } from '../../tools/work-validation.js';

const work = parseWorkXml(`<kalliopework>
  <workhead>
    <source href="https://example.org/book.pdf"/>
    <source id="second" href="https://books.google.dk/books?id=Volume"/>
  </workhead>
  <workbody>
    <text id="a"><head><source pages="3"/></head></text>
    <text id="b"><head><source in="second" pages="38"/></head></text>
    <text id="c"><head><source href="https://hdl.handle.net/123/item"/></head></text>
    <text id="d"><head><title>No source</title></head></text>
    <text id="e"><head><source pages="17"/></head></text>
    <text id="chapter"><head><source href="https://books.google.dk/books?id=Other&amp;pg=PA515"/></head></text>
  </workbody>
</kalliopework>`);
const sourceFor = sourceUrlLookup(work.documentElement);
const sources = new Map(Array.from(work.getElementsByTagName('text'), text =>
  [text.getAttribute('id'), sourceFor(text)],
));

const issues = notes => collectLinkedSourceIssues(
  'work.xml', parseWorkXml(`<text id="owner">${notes}</text>`), sources,
);

it('checks a linked text’s inherited PDF even with a page fragment and a verse range', () => {
  const result = issues(`<note><xref poem="a,25-32"/>
    <a href="https://example.org/book.pdf#page=8">↬</a></note>`);
  expect(result).toHaveLength(1);
  expect(result[0]).toContain('work.xml#owner');
  expect(result[0]).toContain('book.pdf');
});

it('matches a Google Books volume selected by source/@in across pages and domains', () => {
  expect(issues(`<footnote><a href="https://books.google.com/books?pg=PA38&amp;id=Volume">↬</a>
    <a poem="b">Title</a></footnote>`)).toHaveLength(1);
});

it('checks a chapter’s own Google Books link without mistaking the default PDF for its source', () => {
  const result = issues(`<footnote><a poem="chapter">Chapter 3</a>
    <a href="https://books.google.dk/books?id=Other&amp;pg=PA515">↬</a>
    <a href="https://example.org/book.pdf">↬</a></footnote>`);
  expect(result).toHaveLength(1);
  expect(result[0]).toContain('PA515');
});

it('only flags the repeated source in a note with multiple targets and sources', () => {
  const result = issues(`<note><xref poem="a"/><xref poem="c"/>
    <a href="https://example.org/other.pdf">↬</a>
    <a href="https://hdl.handle.net/123/item">↬</a></note>`);
  expect(result).toHaveLength(1);
  expect(result[0]).toContain('123/item');
});

it('reports one redundant link when several texts share the same source', () => {
  const result = issues(`<footnote><a poem="a">First</a><xref poem="e"/>
    <a href="https://example.org/book.pdf#page=17">↬</a></footnote>`);
  expect(result).toHaveLength(1);
  expect(result[0]).toContain('book.pdf#page=17');
});

it('keeps notes separate and permits other sources and texts without a source', () => {
  expect(issues(`<note><a poem="a">Title</a></note>
    <note><xref poem="b"/><xref poem="c"/><xref poem="d"/>
      <a href="https://example.org/book.pdf">↬</a>
      <a href="https://books.google.dk/books?id=Other&amp;pg=PA38">↬</a>
      <a href="https://hdl.handle.net/123/other">↬</a>
    </note>`)).toEqual([]);
});
