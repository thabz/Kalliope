import { renderToStaticMarkup } from 'react-dom/server';
import TextContent from '../components/textcontent.js';
import { htmlToXml } from '../tools/libs/helpers.js';
import { asterismIssues } from '../tools/asterisms.js';
import { poetryLinesFromXml } from '../tools/poetic-form/metre-analysis.js';

const check = xml => asterismIssues(xml, 'test.xml');
const between = line => `Før\n\n${line}\n\nEfter`;

it.each(['<asterism/>', '<asterism variant="raised"/>', '<asterism variant="lowered"/>',
  '<asterism variant="flat"/>', '<asterism/> <asterism/> <asterism/>'])('centres %s without counting a verse', line => {
  const xml = between(line);
  expect(check(xml)).toEqual([]);
  const lines = htmlToXml(xml, {}, true);
  expect(lines[2]).toEqual([line, { center: true, html: true }]);
  expect(lines[4][1].num).toBe(2);
  expect(poetryLinesFromXml(`<poetry>${xml}</poetry>`)).toEqual(['Før', 'Efter']);
  const html = renderToStaticMarkup(<TextContent type="poetry" contentHtml={lines} />);
  const variant = line.match(/variant="(\w+)"/)?.[1];
  expect(html).toContain(variant == null ? '⁂' : `class="asterism ${variant}"`);
});

it.each(['***', '* * *', '<center>* *</center>\n<center>\n*\n</center>', '*  \t*   *', '⁂', '<center>⁂ ⁂</center>', '<i>***</i>',
  '<nonum><center>* *</center></nonum>\n<center>*</center>', '*\n*\n*',
  '<asterism variant="wrong"/>', 'Ord <asterism/>', '<center><asterism/></center>'])('rejects %s', line => {
  expect(check(between(line))).toEqual([expect.stringContaining('test.xml:3:')]);
});

it.each(['Før\n<asterism/>\n\nEfter', 'Før\n\n<asterism/>\nEfter',
  'Før\n\n\n<asterism/>\n\nEfter', 'Før\n\n<asterism/>\n\n\nEfter',
  '<pb n="1"/>\n<asterism/>\n\nEfter', '<!-- asterism-spacing: uden kilde -->\n<asterism/>\n\nEfter'])('checks spacing in %s', xml => {
  expect(check(xml)).toHaveLength(1);
});

it('flags both rows of a duplicated ornament', () => {
  expect(check(between('* * *\n\n* * *'))).toHaveLength(2);
});

it('allows a local, sourced spacing exception', () => {
  expect(check('Før\n<!-- asterism-spacing: Trykt tæt under rubrikken https://example.org/1.jpg -->\n<asterism/>\n\nEfter')).toEqual([]);
});

it.each(['<right>* * *</right>', 'N***', '<sup>***</sup>', 'Tekst *** her', '*', '**', '* * * *', '*****'])('preserves %s', line => {
  expect(check(between(line))).toEqual([]);
});
