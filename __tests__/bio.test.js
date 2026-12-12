import { renderToStaticMarkup } from 'react-dom/server';
import BioPage, { BiographyContent, PersonMeta, PersonPortrait } from '../pages/bio.js';
import LangContext from '../common/LangContext.js';

const poet = {
  type: 'poet',
  name: {
    firstname: 'André',
    lastname: 'Chénier',
    fullname: 'André Marie de Chénier',
  },
  period: {
    born: { date: '1762-10-30', place: 'Konstantinopel' },
    dead: { date: '1794-07-25', place: 'Paris' },
  },
};

it('links the debut in both biography and timeline', () => {
  const debut = { id: 'sang', title: 'Sang', date: '1831-03-08' };
  const html = renderToStaticMarkup(
    <LangContext.Provider value="da">
      <BioPage lang="da" poet={{ ...poet, id: 'test', country: 'dk', debuts: [debut] }}
        portraits={[]} biographies={[]} identifiers={{}}
        timeline={[{ type: 'debut', date: debut.date, debut }]} />
    </LangContext.Provider>
  );
  expect(html).toContain('8/3 1831');
  expect(html.match(/href="\/da\/text\/sang"/g)).toHaveLength(2);
  expect(html.match(/Litterær debut/g)).toHaveLength(2);
});

describe('biography timeline artwork', () => {
  it('renders the artist and museum links from the timeline image metadata', () => {
    const html = renderToStaticMarkup(
      <LangContext.Provider value="da">
        <BioPage
          lang="da"
          poet={{ ...poet, id: 'chenier', country: 'fr' }}
          portraits={[]}
          biographies={[]}
          identifiers={{}}
          timeline={[{
            date: '1801-04-02', type: 'image', is_history_item: true,
            src: '/images/lorentzen/slaget-paa-rheden-1802.jpg',
            artist: { id: 'lorentzen', name: { firstname: 'C. A.', lastname: 'Lorentzen' } },
            museum: { id: 'fnm', name: 'Frederiksborg' },
            content_html: [['Slaget paa Rheden']], content_lang: 'da',
            remoteUrl: 'https://example.org/artwork',
          }]}
        />
      </LangContext.Provider>
    );
    expect(html).toContain('href="/da/works/lorentzen"');
    expect(html).toContain('href="/da/museum/fnm"');
    expect(html).toContain('href="https://example.org/artwork"');
  });
});

describe('biography footnotes', () => {
  it('renders an errata note and its numbered footnote without crashing', () => {
    const html = renderToStaticMarkup(
      <BiographyContent
        biography={{
          content_html: [['Anskuelse af Gb.<footnote type="errata">Gb.] Gs.</footnote>', { html: true }]],
          content_lang: 'da',
          sources: [],
        }}
        lang="da"
      />
    );

    expect(html).toContain('Anskuelse af Gb.');
    expect(html).toContain('name="note-1"');
    expect(html).toContain('href="#note-1"');
    expect(html).toContain('Gb.] Gs.');
  });
});

describe('biography person metadata', () => {
  it('omits baptism when it is unknown', () => {
    const html = renderToStaticMarkup(<PersonMeta poet={poet} lang="da" />);

    expect(html).not.toContain('Døbt');
  });

  it('shows a documented baptism', () => {
    const html = renderToStaticMarkup(
      <PersonMeta
        poet={{
          ...poet,
          period: {
            ...poet.period,
            baptized: { date: '1762-11-01', place: 'Konstantinopel' },
          },
        }}
        lang="da"
      />
    );

    expect(html).toContain('Døbt');
    expect(html).toContain('1/11 1762');
    expect(html).toContain('Konstantinopel');
  });
});


describe('biography portrait gallery', () => {
  const family = {
    src: '/images/poet/family.jpg',
    primary: false,
    content_html: [['Familieportræt']],
    content_lang: 'da',
  };

  it('renders a gallery without a primary portrait', () => {
    const html = renderToStaticMarkup(
      <PersonPortrait poet={{ has_portraits: true }} portraits={[family]} lang="da" />
    );
    expect(html).toContain('/images/poet/t/family-w800.jpg');
    expect(html).toContain('Familieportræt');
  });

  it('starts at the primary portrait when one is present', () => {
    const html = renderToStaticMarkup(
      <PersonPortrait poet={{ has_portraits: true }} portraits={[
        family,
        { ...family, src: '/images/poet/adult.jpg', primary: true },
      ]} lang="da" />
    );
    expect(html).toContain('/images/poet/t/adult-w800.jpg');
    expect(html).not.toContain('/images/poet/t/family-w800.jpg');
  });
});
