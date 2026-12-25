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

it.each([
  ['en', 'Awaiting digitisation (pp. 158–159).', 'Omitted for copyright reasons.'],
  ['de', 'Digitalisierung steht noch aus (S. 158–159).', 'Aus urheberrechtlichen Gründen nicht wiedergegeben.'],
  ['fr', 'En attente de numérisation (p. 158–159).', 'Omis pour des raisons de droit d’auteur.'],
])('oversætter begge forklaringer på %s', (lang, pages, copyright) => {
  const markup = renderToStaticMarkup(<TOC lang={lang} toc={[
    { type: 'missing-text', title: 'Krigerfesten', reason: 'facsimile', pages: '158-159' },
    { type: 'missing-text', title: 'Efteraar', authorName: 'Digteren', reason: 'copyright' },
  ]} />);
  expect(markup).toContain(pages);
  expect(markup).toContain(copyright);
});

it.each([
  ['158', 'p. 158'],
  ['158 – 159', 'pp. 158–159'],
  ['158, 161', 'pp. 158, 161'],
])('vælger engelsk sideforkortelse for %s', (pages, reference) => {
  const markup = renderToStaticMarkup(<TOC lang="en" toc={[
    { type: 'missing-text', title: 'Krigerfesten', reason: 'facsimile', pages },
  ]} />);
  expect(markup).toContain(`Awaiting digitisation (${reference}).`);
});
