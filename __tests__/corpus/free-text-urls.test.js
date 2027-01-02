import { execFileSync } from 'child_process';
import { readFileSync } from 'fs';
import { DOMParser } from '@xmldom/xmldom';

const webUrl = /\b(?:(?:https?|ftp):\/\/|www\.)[^\s<>]+/iu;

const freeTextUrls = xml => {
  const issues = [];
  const visit = node => {
    if (node.nodeType === 1 && ['link', 'deep-link'].includes(node.nodeName) &&
        node.parentNode.nodeName === 'museum') return;
    if (node.nodeType === 3 || node.nodeType === 4) {
      const match = node.data.match(webUrl);
      if (match) {
        const line = node.lineNumber + node.data.slice(0, match.index).split('\n').length - 1;
        issues.push(`${line}: <${node.parentNode.nodeName}> ${match[0]}`);
      }
    }
    for (let child = node.firstChild; child; child = child.nextSibling) visit(child);
  };
  visit(new DOMParser().parseFromString(xml, 'text/xml'));
  return issues;
};

it('checks text and CDATA but allows attributes, comments and museum URL fields', () => {
  expect(freeTextUrls(`<root>
    <source href="https://example.org/book.pdf"/>
    <!-- https://example.org -->
    <museum><link>https://example.org</link><deep-link>https://example.org/item</deep-link></museum>
    <note><i>Kilde</i> https://example.org/book.pdf#page=11</note>
    <body><![CDATA[www.example.org]]></body>
  </root>`)).toEqual(['5: <note> https://example.org/book.pdf#page=11', '6: <body> www.example.org']);
});

it('keeps web URLs out of free text in corpus XML', () => {
  const files = execFileSync('git', ['ls-files', '-z', '--', 'fdirs', 'content'], { encoding: 'utf8' })
    .split('\0').filter(file => file.endsWith('.xml'));
  expect(files.length).toBeGreaterThan(0);
  const issues = [];
  for (const file of files) {
    const xml = readFileSync(file, 'utf8');
    if (!webUrl.test(xml) && !xml.includes('&#')) continue;
    for (const issue of freeTextUrls(xml)) issues.push(`${file}:${issue}`);
  }
  expect(issues).toEqual([]);
});
