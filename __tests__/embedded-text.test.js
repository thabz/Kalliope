jest.mock('../tools/libs/caching.js', () => ({
  isFileModified: jest.fn(() => true), loadCachedJSON: jest.fn(() => null),
  writeCachedJSON: jest.fn(), markFileDirty: jest.fn(), force_reload: false,
}));
import { build_textrefs } from '../tools/build-static/textrefs.js';
import fs from 'fs';
import { execFileSync } from 'child_process';
import { renderToStaticMarkup } from 'react-dom/server';
import { DOMParser } from '@xmldom/xmldom';
import { buildTextBlocks } from '../tools/build-static/text-blocks.js';
import { embeddedTextIssues } from '../tools/build-static/embedded-text.js';
import { build_section_toc } from '../tools/build-static/toc.js';
import TOC from '../components/toc.js';
import TextContent from '../components/textcontent.js';

const collected = { texts: new Map(), keywords: new Map(), dict: new Map() };
const parse = xml => new DOMParser().parseFromString(xml, 'text/xml');
const fixture = () => parse(`<workbody author="molbech"><text id="act" skip-index="true">
<head><title>Tredje Akt</title></head><body><prose>Før digtet.</prose>
<text id="poem" context-font-size="small" context-indent="8" context-quotes="stanzas">
<head><firstline>En rose</firstline><notes><note>Kun på digtsiden.</note></notes></head>
<body><poetry>En <i>rose</i>
blomstrer.

Og visner.</poetry></body></text>
<prose>Efter digtet.</prose></body></text></workbody>`);
const lines = blocks => blocks.flatMap(block => block.lines.map(([line]) => line)).join('\n');

describe('contiguous embedded poems', () => {
  it('shows the printed heading of Hyacintherne only once and keeps the first verse numbered 1', () => {
    const doc = parse(`<text><body><pb n="160" facs="159.jpg"/><text id="poem" context-heading="true" context-indent="6">
<head><title>Hyacintherne</title><subtitle>(Til Prof. Heiberg, hans Kone og Moder.)</subtitle></head>
<body><poetry>Naar Vaaren atter paa Mark og Eng</poetry></body></text></body></text>`);
    const [parent, poem] = Array.from(doc.getElementsByTagName('text'));
    const block = buildTextBlocks(parent, collected).find(item => item.anchor === poem.getAttribute('id'));
    const [title, subtitle, blank, first] = block.lines;
    expect(title[0]).toContain('<pb n="160" facs="159.jpg"/>');
    expect(title[1].center).toBe(true);
    expect(subtitle[1].center).toBe(true);
    expect(title[1].num).toBeUndefined();
    expect(subtitle[1].num).toBeUndefined();
    expect(blank).toEqual(['']);
    expect(first[0].trim()).toBe('Naar Vaaren atter paa Mark og Eng');
    expect(first[1].num).toBe(1);
    const html = renderToStaticMarkup(<TextContent type="poetry" options={block.options} contentHtml={block.lines}/>);
    expect(html.match(/Hyacintherne/g)).toHaveLength(1);
    expect(html.match(/\(Til Prof\. Heiberg, hans Kone og Moder\.\)/g)).toHaveLength(1);
    expect(lines(buildTextBlocks(poem, collected))).not.toMatch(/Hyacintherne|Til Prof\. Heiberg/);
    poem.removeAttribute('context-heading');
    const withoutHeading = buildTextBlocks(parent, collected).find(item => item.anchor === block.anchor);
    expect(withoutHeading.lines[0][0]).toContain('Naar Vaaren');
  });

  it('keeps signatures and headings aligned when the surrounding verse is indented', () => {
    const doc = parse(`<text><body><text id="poem" context-indent="6"><body><poetry>
<nonum><center>Overskrift</center></nonum>
Et vers
<nonum><right><w>Underskrift.</w></right></nonum>
</poetry></body></text></body></text>`);
    const [parent, poem] = Array.from(doc.getElementsByTagName('text'));
    const embedded = buildTextBlocks(parent, collected)[0].lines;
    const standalone = buildTextBlocks(poem, collected)[0].lines;
    expect(embedded[0][1].center).toBe(true);
    expect(embedded[1][0]).toMatch(/^\s+Et vers$/);
    expect(standalone[1][0]).toBe('Et vers');
    expect(embedded[2]).toEqual(standalone[2]);
    expect(embedded[2][1].right).toBe(true);
  });

  it.each(['   ', '\n<!-- source note -->\n   '])('rejects a page marker without following block content: %j', empty => {
    const doc = parse(`<text><head><title>Digt</title></head><body><pb facs="002.jpg"/><poetry>${empty}</poetry></body></text>`);
    expect(() => buildTextBlocks(doc.documentElement, collected)).toThrow('must precede content');
  });

  it('attaches a parent page marker after leading comment lines without numbering an empty verse', () => {
    const doc = parse('<text><head><title>Digt</title></head><body><pb facs="002.jpg"/><poetry>\n<!-- source note -->\nFørste vers\nAndet vers</poetry></body></text>');
    const block = buildTextBlocks(doc.documentElement, collected)[0];
    expect(block.lines.map(([line, options]) => [line, options.num])).toEqual([
      ['<pb facs="002.jpg"/>Første vers', 1],
      ['Andet vers', 2],
    ]);
  });

  it('keeps parent page transitions before embedded verse and the next prose block', () => {
    const doc = fixture();
    const [act, poem] = Array.from(doc.getElementsByTagName('text'));
    const body = act.getElementsByTagName('body')[0];
    const blank = doc.createElement('pb');
    blank.setAttribute('facs', '001.jpg');
    const start = doc.createElement('pb');
    start.setAttribute('n', '3');
    start.setAttribute('facs', '002.jpg');
    body.insertBefore(blank, poem);
    body.insertBefore(start, poem);
    const after = doc.createElement('pb');
    after.setAttribute('n', '4');
    after.setAttribute('facs', '003.jpg');
    body.insertBefore(after, act.getElementsByTagName('prose')[1]);
    const withMarkers = parse(doc.toString());
    const [parentWithMarkers, childWithMarkers] = Array.from(withMarkers.getElementsByTagName('text'));
    const context = buildTextBlocks(parentWithMarkers, collected);
    expect(context.map(block => block.type)).toEqual(['prose', 'poetry', 'prose']);
    expect(context[1].lines[0][0]).toContain('<pb facs="001.jpg"/><pb n="3" facs="002.jpg"/>');
    expect(context[1].lines[0][0]).toContain('»En <i>rose</i>');
    expect(context[2].lines[0][0]).toContain('<pb n="4" facs="003.jpg"/>Efter digtet.');
    expect(lines(buildTextBlocks(childWithMarkers, collected))).not.toContain('<pb');
  });

  it('allows body page markers before content blocks but rejects a trailing marker', () => {
    const doc = fixture();
    doc.documentElement.removeAttribute('author');
    const body = doc.getElementsByTagName('body')[0];
    const marker = doc.createElement('pb');
    marker.setAttribute('facs', '002.jpg');
    body.insertBefore(marker, doc.getElementsByTagName('text')[1]);
    const xml = () => `<kalliopework id="1900" author="molbech"><workhead><title>Digte</title><year>1900</year></workhead>${doc}</kalliopework>`;
    const validate = () => execFileSync('xmllint', ['--noout', '--relaxng', 'schemas/kalliopework.rng', '-'], {input: xml(), stdio: 'pipe'});
    expect(validate).not.toThrow();
    body.appendChild(marker.cloneNode(false));
    expect(validate).toThrow();
  });

  it('uses the same verse in both views, with contextual styling only in the act', () => {
    const doc = fixture();
    const [act, poem] = Array.from(doc.getElementsByTagName('text'));
    const standalone = buildTextBlocks(poem, collected);
    const context = buildTextBlocks(act, collected);
    expect(context.map(block => block.type)).toEqual(['prose', 'poetry', 'prose']);
    expect(context[1].anchor).toBe('poem');
    expect(context[1].options.fontSize).toBe('small');
    expect(standalone[0].options.fontSize).toBeNull();
    expect(lines(standalone)).toContain('En <i>rose</i>');
    expect(lines(standalone)).not.toContain('»');
    expect(lines(context)).toContain('»En <i>rose</i>');
    expect(lines(context)).toContain('blomstrer.«');
    expect(lines(context)).toContain('»Og visner.«');
    expect(lines(context)).not.toContain('Kun på digtsiden');
    const html = renderToStaticMarkup(<TextContent type="poetry" options={context[1].options} contentHtml={context[1].lines}/>);
    expect(html).toContain('<i>rose</i>');
    expect(html).not.toContain('<code');
    poem.getElementsByTagName('i')[0].firstChild.data = 'blomst';
    expect(lines(buildTextBlocks(poem, collected))).toContain('blomst');
    expect(lines(buildTextBlocks(act, collected))).toContain('blomst');
  });

  it('nests poem links under the act in the work TOC without a separate collection', () => {
    const toc = build_section_toc(fixture().documentElement);
    expect(toc).toHaveLength(1);
    expect(toc[0].id).toBe('act');
    expect(toc[0].content.map(item => item.id)).toEqual(['poem']);
    const html = renderToStaticMarkup(<TOC toc={toc} lang="da"/>);
    expect(html).toContain('/da/text/act');
    expect(html).toContain('/da/text/poem');
    expect(html).toContain('En rose');
  });

  it('validates contiguous poems and rejects interrupted or misplaced structures', () => {
    const doc = fixture();
    const [act, poem] = Array.from(doc.getElementsByTagName('text'));
    expect(embeddedTextIssues(act)).toEqual([]);
    expect(embeddedTextIssues(poem)).toEqual([]);
    poem.getElementsByTagName('body')[0].appendChild(doc.createElement('prose'));
    expect(embeddedTextIssues(poem).join(' ')).toContain('exactly one poetry block');
    act.getElementsByTagName('prose')[0].appendChild(poem);
    expect(embeddedTextIssues(poem).join(' ')).toContain('directly inside');
    act.setAttribute('context-indent', '8');
    expect(embeddedTextIssues(act).join(' ')).toContain('require an embedded text');
  });

  it('attributes a note reference to its embedded poem rather than also to the act', () => {
    const refs = build_textrefs({
      poets: new Map([['molbech', {}]]),
      workids: new Map([['molbech', ['1877']]]), texts: new Map(),
    });
    expect(refs.get('stubmoralskea2').mention).toContain('molbech2005042801');
    expect(refs.get('stubmoralskea2').mention).not.toContain('molbech2019071604');
  });

  it.each([
    ['oehlenschlaeger/1805', 'oehlenschlaeger2026110901', 'oehlen2002102202', '12-13'],
    ['oehlenschlaeger/1805', 'oehlenschlaeger2026110902', 'oehlen2002102402', '52'],
    ['oehlenschlaeger/1805', 'oehlenschlaeger2026110903', 'oehlen2002102701', '93'],
    ['wessel/1772', 'wessel2026110901', '19990208005', '13-14'],
  ])('publishes the selected poem %s/%s under its original scene with its own source pages', (work, id, parentId, pages) => {
    const doc = parse(fs.readFileSync(`fdirs/${work}.xml`, 'utf8'));
    const texts = Array.from(doc.getElementsByTagName('text'));
    const poem = texts.find(node => node.getAttribute('id') === id);
    const parent = texts.find(node => node.getAttribute('id') === parentId);
    expect(embeddedTextIssues(poem)).toEqual([]);
    expect(poem.parentNode.parentNode).toBe(parent);
    expect(poem.getElementsByTagName('source')[0].getAttribute('pages')).toBe(pages);
    expect(parent.getAttribute('skip-index')).toBe('true');
    expect(buildTextBlocks(parent, collected).filter(block => block.anchor === id)).toHaveLength(1);
    expect(buildTextBlocks(poem, collected)).toHaveLength(1);
    if (work === 'wessel/1772') {
      expect(poem.getElementsByTagName('title')[0].textContent).toBe('Aria');
      expect(poem.getElementsByTagName('firstline')[0].textContent).toBe('Skiæbnen bød mig først Johan');
      expect(poem.getElementsByTagName('pb')[0].getAttribute('n')).toBe('14');
      expect(poem.textContent).not.toContain('Hvor nødig Hiertet');
      expect(parent.textContent).toContain('Hvor nødig Hiertet');
    }
    expect(() => execFileSync('xmllint', ['--noout', '--relaxng', 'schemas/kalliopework.rng', '-'], {
      input: doc.toString(), stdio: 'pipe',
    })).not.toThrow();
  });

  it('keeps the published Molbech IDs once, inside Ambrosius, with valid XML', () => {
    const xml = fs.readFileSync('fdirs/molbech/1877.xml', 'utf8');
    const other = fs.readFileSync('fdirs/molbech/andre.xml', 'utf8');
    const doc = parse(xml);
    for (const id of ['molbech2005042801', 'molbech2005042802']) {
      const texts = Array.from(doc.getElementsByTagName('text')).filter(text => text.getAttribute('id') === id);
      expect(texts).toHaveLength(1);
      expect(other).not.toContain(id);
      expect(embeddedTextIssues(texts[0])).toEqual([]);
    }
    expect(() => execFileSync('xmllint', ['--noout', '--relaxng', 'schemas/kalliopework.rng', '-'], { input: xml, stdio: 'pipe' })).not.toThrow();
  });
});


it('exports the language of each block independently', () => {
  const doc = parse('<text><body><poetry lang="zh">鄭還詩</poetry><prose>Dansk tekst.</prose></body></text>');
  const blocks = buildTextBlocks(doc.documentElement, collected);
  expect(blocks[0].content_lang).toBe('zh');
  expect(blocks[1].content_lang).toBeUndefined();
});

it('renders horizontal Chinese verse only in the blocks that request it', () => {
  const text = parse(`<text><body>
    <poetry writing-mode="horizontal-tb"><nonum><b>一</b></nonum>
玉露凋傷楓樹林，巫山巫峽氣蕭森。</poetry>
    <poetry>好雨知時節，當春乃發生。</poetry>
  </body></text>`).documentElement;
  const blocks = buildTextBlocks(text, collected);
  const html = blocks.map(block => renderToStaticMarkup(
    <TextContent type={block.type} contentLang="zh" contentHtml={block.lines} options={block.options} />
  ));
  expect(html[0]).toContain('horizontal-chinese');
  expect(html[0]).toContain('<b>一</b>');
  expect(html[1]).toContain('vertical-chinese');
});
