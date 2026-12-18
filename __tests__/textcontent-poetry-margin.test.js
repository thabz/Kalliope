import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import TextContent from '../components/textcontent.js';

describe('poetry margin labels', () => {
  it('renders right margin notes beside numbered verses, including wrapped lines', () => {
    const html = renderToStaticMarkup(
      <TextContent type="poetry" contentHtml={[
        ['Femte vers', { num: 5, displayNum: 5, rightMargin: '<i>Gen. VII.</i>' }],
        ['Sjette vers', { num: 6 }],
        ['En lang linje', { wrap: true, rightMargin: 'Dan. VI.' }],
      ]} />
    );
    expect(html).toContain('data-num="5"');
    expect(html).toContain('<span class="poem-right-margin-text" role="note"><i>Gen. VII.</i></span>');
    expect(html).toContain('<span class="poem-right-margin-text" role="note">Dan. VI.</span>');
    expect(html.match(/line-with-right-margin/g)).toHaveLength(3);
    expect(html).not.toContain('with-margin-text');
  });

  it('renders speaker emphasis and the verse as separate text', () => {
    const html = renderToStaticMarkup(
      <TextContent type="poetry" contentHtml={[
        ['Hvad giør du liden Turteldue der?', { num: 1, margin: '<w>Vand.</w>' }],
        ['Jeg sukker.', { num: 2, margin: '<w>Duen.</w>' }],
      ]} />
    );

    expect(html).toContain('<span class="poem-margin-text"><i>Vand.</i></span>');
    expect(html).toContain('<span class="poem-margin-text"><i>Duen.</i></span>');
    expect(html).toContain('Hvad giør du liden Turteldue der?');
    expect(html).not.toContain('&lt;w&gt;');
  });

  it('keeps verse numbers in their existing display field', () => {
    const html = renderToStaticMarkup(
      <TextContent type="poetry" contentHtml={[
        ['Femte vers', { num: 5, displayNum: 5 }],
      ]} />
    );

    expect(html).toContain('data-num="5"');
    expect(html).not.toContain('<span class="poem-margin-text">');
  });
});
