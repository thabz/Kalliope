import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { execFileSync } from 'child_process';
import TextContent from '../components/textcontent.js';
import { FootnoteContainer, FootnoteList } from '../components/footnotes.js';
import { htmlToXml } from '../tools/libs/helpers.js';

const table = '<table><thead><tr><th scope="col">Casus</th><th colspan="3">Sing.</th></tr></thead><tbody><tr><th scope="row">Nom.</th><td>Hesin</td><td>henda</td><td>hetta</td></tr><tr><th scope="row">Dat.</th><td colspan="3">Tajm eller Tajmun.</td></tr></tbody></table>';
const work = content => `<kalliopework id="1822" author="digter"><workhead><title>Qvæder</title><year>1822</year></workhead><workbody><text id="a"><head><firstline>Vers</firstline></head><body><poetry>${content}</poetry></body></text></workbody></kalliopework>`;
const validate = content => execFileSync('xmllint', ['--noout', '--relaxng', 'schemas/kalliopework.rng', '-'], { input: work(content), stdio: ['pipe', 'pipe', 'pipe'] });

it('validates structured note tables and rejects malformed rows and spans', () => {
  expect(() => validate(`Vers<footnote>${table}</footnote>`)).not.toThrow();
  expect(() => validate(`Vers<note>${table}</note>`)).not.toThrow();
  expect(() => validate(table)).toThrow();
  expect(() => validate(`<footnote>${table.replace('colspan="3"', 'colspan="0"')}</footnote>`)).toThrow();
  expect(() => validate('<footnote><table><tbody><tr>Loose text</tr></tbody></table></footnote>')).toThrow();
  expect(() => validate('<footnote><table><td>Orphan</td></table></footnote>')).toThrow();
});

it('preserves table cells through note extraction and renders semantic HTML', () => {
  const contentHtml = htmlToXml(`Vers<footnote>Former\n${table}\nEfter</footnote>`, { texts: new Map(), keywords: new Map(), dict: new Map() }, true);
  expect(contentHtml).toHaveLength(1);
  expect(contentHtml[0][0]).toContain(table);
  const html = renderToStaticMarkup(<FootnoteContainer><TextContent type="poetry" contentHtml={contentHtml}/><FootnoteList/></FootnoteContainer>);
  expect(html.replaceAll('colSpan=', 'colspan=')).toContain(table);
  expect(html).toContain('Former');
  expect(html).toContain('Efter');
  expect(html).not.toContain('&lt;table');
});
