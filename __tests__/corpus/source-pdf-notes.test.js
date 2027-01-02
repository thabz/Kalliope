import { sourceKey } from '../../tools/linked-source-validation.js';
import { DOMParser } from '@xmldom/xmldom';
import { getChildrenByTagName, getChildrenByTagNames } from '../../tools/build-static/xml.js';
import { loadTrackedWorkFiles } from '../../tools/libs/work-files.js';

const facsimileKey = element => {
  const href = element.getAttribute('href')?.trim();
  const key = sourceKey(href);
  if (key == null) return null;
  if (key.startsWith('google-books:') || /\.pdf(?:\?|$)/i.test(key)) return key;
  const match = /^https?:\/\/kalliope\.org\/facsimiles\/([^/]+\/[^/]+)\//i.exec(key);
  return match == null ? null : 'facsimile:' + match[1];
};

const sourceFacsimileNotes = content => {
  const document = new DOMParser().parseFromString(content, 'text/xml');
  const author = document.documentElement.getAttribute('author');
  const issues = [];
  for (const tag of ['note', 'footnote']) {
    for (const note of Array.from(document.getElementsByTagName(tag))) {
      const links = Array.from(note.getElementsByTagName('*')).map(facsimileKey).filter(url => url != null);
      if (links.length === 0) continue;
      for (let parent = note.parentNode; parent.nodeType === 1; parent = parent.parentNode) {
        const sources = getChildrenByTagNames(parent, ['workhead', 'head'])
          .flatMap(head => getChildrenByTagName(head, 'source'));
        if (sources.some(source => links.includes(facsimileKey(source)) ||
          (source.hasAttribute('facsimile') && links.includes('facsimile:' + author + '/' + source.getAttribute('facsimile'))))) {
          issues.push(`${note.lineNumber}: ${note.toString()}`);
          break;
        }
      }
    }
  }
  return issues;
};

it('checks direct links and fragments while allowing references to other PDFs', () => {
  const xml = `<kalliopework>
    <workhead><source href="https://example.org/book.pdf#page=1"/>
      <notes><note><a href="https://example.org/book.pdf">Kilde</a></note></notes>
    </workhead>
    <text><head><source href="https://example.org/text.pdf"/></head>
      <body><footnote><a href="https://example.org/book.pdf#page=3">↬</a></footnote>
      <note><a href="https://example.org/text.pdf#4">s. 4</a></note></body>
    </text>
    <text><head><notes><note><a href="https://example.org/text.pdf">Se også</a></note></notes></head></text>
  </kalliopework>`;
  expect(sourceFacsimileNotes(xml)).toHaveLength(3);
});

it('checks all volumes of the same work even without a poem link', () => {
  const xml = `<kalliopework author="tidsskrifterdk">
    <workhead>
      <source id="may" href="https://books.google.dk/books?id=May" facsimile="may"/>
      <source id="september" href="https://books.google.dk/books?id=September"/>
    </workhead>
    <workbody><text><head><source in="september"/>
      <notes><note><a href="https://books.google.com/books?pg=PA281&amp;id=May">↬</a></note></notes>
    </head><body>
      <footnote><a href="https://kalliope.org/facsimiles/tidsskrifterdk/may/288.jpg">↬</a></footnote>
      <note><a href="https://books.google.dk/books?id=Other">↬</a></note>
      <note><a href="https://kalliope.org/facsimiles/other/may/288.jpg">↬</a></note>
    </body></text></workbody>
  </kalliopework>`;
  expect(sourceFacsimileNotes(xml)).toHaveLength(2);
});

it('keeps links to the source facsimile out of notes and footnotes', () => {
  const issues = [];
  for (const { filename, content } of loadTrackedWorkFiles()) {
    if (/\.pdf|books\.google\.|\/facsimiles\//i.test(content) !== true) continue;
    for (const issue of sourceFacsimileNotes(content)) issues.push(`${filename}:${issue}`);
  }
  expect(issues).toEqual([]);
});
