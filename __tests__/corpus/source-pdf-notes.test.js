import { DOMParser } from '@xmldom/xmldom';
import { getChildrenByTagName, getChildrenByTagNames } from '../../tools/build-static/xml.js';
import { loadTrackedWorkFiles } from '../../tools/libs/work-files.js';

const pdfUrl = element => {
  const url = element.getAttribute('href')?.trim().split('#')[0];
  return url != null && /\.pdf(?:\?|$)/i.test(url) ? url : null;
};

const sourcePdfNotes = content => {
  const document = new DOMParser().parseFromString(content, 'text/xml');
  const issues = [];
  for (const tag of ['note', 'footnote']) {
    for (const note of Array.from(document.getElementsByTagName(tag))) {
      const links = Array.from(note.getElementsByTagName('*')).map(pdfUrl).filter(url => url != null);
      if (links.length === 0) continue;
      for (let parent = note.parentNode; parent.nodeType === 1; parent = parent.parentNode) {
        const sources = getChildrenByTagNames(parent, ['workhead', 'head'])
          .flatMap(head => getChildrenByTagName(head, 'source'));
        if (sources.some(source => links.includes(pdfUrl(source)))) {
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
  expect(sourcePdfNotes(xml)).toHaveLength(3);
});

it('keeps links to the source PDF out of notes and footnotes', () => {
  const issues = [];
  for (const { filename, content } of loadTrackedWorkFiles()) {
    if (/\.pdf/i.test(content) !== true) continue;
    for (const issue of sourcePdfNotes(content)) issues.push(`${filename}:${issue}`);
  }
  expect(issues).toEqual([]);
});
