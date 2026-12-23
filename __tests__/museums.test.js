import { DOMParser } from '@xmldom/xmldom';

import { museumsByCountry } from '../pages/museums.js';
import {
  build_museum_url,
  validateMuseum,
} from '../tools/build-static/museums.js';
import {
  getElementsByTagName,
  getIdentifiers,
  loadXMLDoc,
  safeGetText,
} from '../tools/build-static/xml.js';

const picture = attributes =>
  new DOMParser().parseFromString(`<picture ${attributes}/>`, 'text/xml')
    .documentElement;

const collected = deepLink => ({
  museums: new Map([['museum', { deepLink }]]),
});

describe('museum groups', () => {
  it('sorts countries and museums predictably', () => {
    const museums = [
      { id: 'b', sortName: 'Beta', country: 'dk' },
      { id: 'a', sortName: 'Alpha', country: 'dk' },
      { id: 'c', sortName: 'Gamma', country: 'de' },
    ];

    expect(museumsByCountry(museums, 'da')).toEqual([
      {
        title: 'Danmark',
        items: [
          { id: 'a', sortName: 'Alpha', country: 'dk' },
          { id: 'b', sortName: 'Beta', country: 'dk' },
        ],
      },
      {
        title: 'Tyskland',
        items: [{ id: 'c', sortName: 'Gamma', country: 'de' }],
      },
    ]);
  });

  it.each([
    ['da', ['albertina', 'aargauer']],
    ['en', ['aargauer', 'albertina']],
  ])('uses the page language for museum names (%s)', (lang, expected) => {
    const museums = [
      { id: 'aargauer', sortName: 'Aargauer Kunsthaus', country: 'at' },
      { id: 'albertina', sortName: 'Albertina, Wien', country: 'at' },
    ];

    expect(museumsByCountry(museums, lang)[0].items.map(item => item.id))
      .toEqual(expected);
  });

  it('places missing metadata in an explicit group', () => {
    const museums = [{ id: 'x', sortName: 'Ukendt museum', country: null }];
    expect(museumsByCountry(museums, 'en')[0].title).toBe('Unknown country');
  });

  it('has country metadata for every registered museum', () => {
    const doc = loadXMLDoc('content/museums.xml');
    const museums = getElementsByTagName(doc, 'museum');

    museums.forEach((museum) => {
      expect(safeGetText(museum, 'country')).not.toBeNull();
    });
  });

  it('stops the static build when country metadata is missing', () => {
    expect(() =>
      validateMuseum({ id: 'museum', country: null }),
    ).toThrow('content/museums.xml: museum museum mangler <country>.');
  });

  it('allows wikidata as the museum identifier', () => {
    const doc = new DOMParser().parseFromString(
      '<museum><country>dk</country><identifiers><wikidata>Q1</wikidata></identifiers></museum>',
      'text/xml',
    ).documentElement;
    expect(getIdentifiers(doc)).toEqual({ wikidata: 'Q1' });
  });

  it('rejects identifiers not allowed for museums', () => {
    const doc = new DOMParser().parseFromString(
      '<museum><identifiers><oclc>1</oclc></identifiers></museum>',
      'text/xml',
    ).documentElement;
    expect(() => getIdentifiers(doc)).toThrow('ikke-tilladt identifikator <oclc>');
  });
});

describe('museum links', () => {
  it('prefers an explicit picture source link', () => {
    expect(
      build_museum_url(
        picture(
          'href="https://source.example/image" museum="museum" objid="work-slug"',
        ),
        collected('https://example.com/works/${objId}'),
      ),
    ).toBe('https://source.example/image');
  });

  it('builds links from the identifier required by the template', () => {
    expect(
      build_museum_url(
        picture('museum="museum" objid="work-slug" invnr="123"'),
        collected('https://example.com/works/${objId}'),
      ),
    ).toBe('https://example.com/works/work-slug');
  });

  it('omits links when the identifier required by the template is missing', () => {
    expect(
      build_museum_url(
        picture('museum="museum" invnr="123"'),
        collected('https://example.com/works/${objId}'),
      ),
    ).toBeNull();
  });
});
