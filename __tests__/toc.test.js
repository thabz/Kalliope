import { renderToStaticMarkup } from 'react-dom/server';
import TOC from '../components/toc.js';

const text = { type: 'text', id: 'poem', title: [['Digt']], prefix: 'I.' };

describe('indholdsfortegnelsens digternavne', () => {
  it('viser hovedtekstens forfatter før de indlejrede digte', () => {
    const markup = renderToStaticMarkup(<TOC lang="da" toc={[{
      ...text, authorName: 'Frederik Hammerich',
      content: [{ type: 'text', id: 'embedded', title: [['Indlejret digt']] }],
    }]} />);
    expect(markup.indexOf('Frederik Hammerich')).toBeLessThan(
      markup.indexOf('Indlejret digt')
    );
  });

  it('viser navn og tankestreg uden for titlens link, også i underafsnit', () => {
    const markup = renderToStaticMarkup(<TOC lang="da" toc={[{
      type: 'section', title: [['Afsnit']], content: [{
        ...text, authorName: 'Jens Zetlitz',
      }],
    }]} />);
    expect(markup).toContain('</a><span class="author"><span class="author-separator"> — </span>Jens Zetlitz</span>');
    expect(markup).toMatch(/<a href="\/da\/text\/poem">[\s\S]*Digt[\s\S]*<\/a>/);
    expect(markup).toContain('I.');
  });

  it.each([undefined, ''])('udelader tomme eller manglende navne (%s)', authorName => {
    const markup = renderToStaticMarkup(
      <TOC lang="da" toc={[{ ...text, authorName }]} />
    );
    expect(markup).not.toContain('<span class="author">');
    expect(markup).not.toContain(' — ');
  });
});

it('bevarer rækkefølgen uden links til udeladte bidrag', () => {
  const markup = renderToStaticMarkup(<TOC lang="da" toc={[text,
    { type: 'missing-text', title: 'Krigerfesten', reason: 'facsimile', pages: '158-159' },
    { type: 'missing-text', title: 'Efteraar', authorName: 'Digteren', reason: 'copyright' },
  ]} />);
  expect(markup.match(/<a /g)).toHaveLength(1);
  expect(markup).toMatch(/Digt.*Krigerfesten.*Afventer digitalisering af s. 158–159.*Efteraar.*Digteren.*Udeladt af ophavsretlige grunde/s);
});
