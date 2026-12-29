import { renderToStaticMarkup } from 'react-dom/server';
import * as Client from '../common/client.js';
import LangContext from '../common/LangContext.js';
import TextPage, { blocksHaveMarginNotes } from '../pages/text.js';

jest.mock('../common/client.js', () => ({
  text: jest.fn(),
  poet: jest.fn(),
}));

describe('text page blocks', () => {
  it('accepts linkable sections without text blocks', () => {
    expect(blocksHaveMarginNotes(null)).toBe(false);
  });

  it('detects margin notes in text blocks', () => {
    const blocks = [
      {
        lines: [['En linje <margin>med en note</margin>.']],
      },
    ];

    expect(blocksHaveMarginNotes(blocks)).toBe(true);
  });
});

describe('text page breadcrumbs', () => {
  const poet = {
    id: 'oehlenschlaeger',
    country: 'dk',
    name: { firstname: 'Adam', lastname: 'Oehlenschläger' },
  };
  const collection = {
    id: 'antologierdk',
    type: 'collection',
    country: 'dk',
    name: { firstname: 'Antologier' },
  };
  const textData = {
    poet,
    work: {
      id: '1845-gaea',
      poet_id: collection.id,
      title: 'Gæa',
      breadcrumbtitle: '1845',
      year: '1845',
      parent: {
        id: '1845-1847-gaea',
        poet_id: collection.id,
        title: 'Gæa',
        year: '1845-47',
      },
    },
    section_titles: [{ title: 'Digte af A. Oehlenschläger' }],
    text: {
      id: 'oehlenschlaeger20260814006',
      title: 'Sangens Echo',
      linktitle: 'Sangens Echo',
      notes: [], pictures: [], keywords: [], variants: [], refs: [], blocks: [],
    },
  };

  beforeEach(() => jest.clearAllMocks());

  it('shows continuation before other metadata with only the available neighbours', () => {
    const render = series => renderToStaticMarkup(
      <LangContext.Provider value="da">
        <TextPage {...textData} text={{ ...textData.text, first_print: true, series }} lang="da" />
      </LangContext.Provider>
    );
    const prev = { id: 'a', issue: '209' };
    const next = { id: 'c', issue: '211' };
    const html = render({ part: 2, total: 3, prev, next });
    expect(html).toContain('href="/da/text/a"');
    expect(html).toContain('href="/da/text/c"');
    expect(html.replace(/<[^>]+>/g, '')).toContain(
      'FortsættelseAfsnit 2 af 3. Fortsættelse fra nr. 209. Fortsættes i nr. 211.Kilde'
    );
    expect(render({ part: 1, total: 3, next })).not.toContain('Fortsættelse fra');
    expect(render({ part: 3, total: 3, prev })).not.toContain('Fortsættes i');
    expect(render(null)).not.toContain('Fortsættelse');
  });

  const renderPublication = (changes, lang = 'da') => renderToStaticMarkup(
    <LangContext.Provider value={lang}>
      <TextPage {...textData} text={{ ...textData.text, ...changes }} lang={lang} />
    </LangContext.Provider>
  );

  it.each([
    ['da', 'Førstetryk', 'Debut'],
    ['en', 'First printing', 'Debut'],
    ['de', 'Erstdruck', 'Debüt'],
    ['fr', 'Première impression', 'Débuts'],
  ])('puts both labels after the source link in %s', (lang, first, debut) => {
    const html = renderPublication({
      source: { source: '<i>Avisen</i>.', pages: '2-3', digitalUrl: 'https://example.org/scan' },
      debut: true, first_print: true,
    }, lang);
    expect(html).toContain('href="https://example.org/scan"');
    expect(html.replace(/<[^>]+>/g, '')).toContain(`Avisen, s. 2–3. ↬ ${first} ${debut}`);
    expect(html.match(/inline-label/g)).toHaveLength(2);
    expect(html).toMatch(/↬<\/a><\/span> <span class="[^"]*inline-label">/);
  });

  it('labels only the corresponding edition after its linked citation', () => {
    const html = renderPublication({
      source: { source: 'Samling.' },
      variants: [
        { id: 'orig', citation: '<a poem="orig">»Sang«</a>, i: Avisen.', first_print: true },
        { id: 'later', citation: 'Genoptryk.' },
      ],
    });
    expect(html).toContain('href="/da/text/orig"');
    expect(html.replace(/<[^>]+>/g, '')).toContain(
      'KildeSamling.Andre udgaver»Sang«, i: Avisen. FørstetrykGenoptryk.'
    );
    expect(html.match(/inline-label/g)).toHaveLength(1);
    expect(renderPublication({ source: { source: 'Samling.' } })).not.toContain('inline-label');
  });

  it('keeps debut independent of first printing and supports missing citations', () => {
    const html = renderPublication({
      debut: true,
      variants: [{ id: 'orig', poetId: poet.id, title: 'Sang', work: 'Bog', first_print: true }],
    });
    expect(html.replace(/<[^>]+>/g, '')).toContain('Kilde DebutAndre udgaver»Sang«Bog Førstetryk');
  });

  it('keeps one full blank line around a rule at a block boundary', () => {
    const data = JSON.parse(JSON.stringify(textData));
    data.text.blocks = [
      { type: 'prose', lines: [
        ['A'], [''], ['B'], [''], ['<hr/>', { html: true, hr: true }], [''],
      ], options: {} },
      { type: 'poetry', lines: [['C']], options: {} },
      { type: 'prose', lines: [['D']], options: {} },
    ];
    const html = renderToStaticMarkup(
      <LangContext.Provider value="da"><TextPage {...data} lang="da" /></LangContext.Provider>
    );
    expect(html.match(/class="[^"]*half-height-blank/g)).toHaveLength(1);
    expect(html).toMatch(/class="[^"]*poem-hr spaced-rule/);
    expect(html.match(/style="margin-top:1.5em"/g)).toHaveLength(1);
    expect(html).toMatch(/>C<.*style="margin-top:1.5em".*>D</s);
  });

  it('uses the Chinese block language within a Danish text', () => {
    const data = JSON.parse(JSON.stringify(textData));
    data.text.content_lang = 'da';
    data.text.blocks = [{ type: 'poetry', content_lang: 'zh', lines: [['鄭還詩', {}]], options: {} }];
    const html = renderToStaticMarkup(<LangContext.Provider value="da"><TextPage {...data} lang="da" /></LangContext.Provider>);
    expect(html).toMatch(/class="[^"]*vertical-chinese/);
    expect(html).toContain('lang="zh"');
  });

  it.each([
    ['da', 'Fra', '3. akt, 3. scene', 'Læs i sammenhæng'],
    ['en', 'From', 'act 3, scene 3', 'Read in context'],
    ['de', 'Aus', '3. Akt, 3. Szene', 'Im Zusammenhang lesen'],
    ['fr', 'Extrait de l’œuvre', 'acte 3, scène 3', 'Lire dans son contexte'],
  ])('renders the automatic context note and its link in the sidebar in %s', (lang, from, location, label) => {
    const data = JSON.parse(JSON.stringify(textData));
    data.text.parent_text_id = 'act';
    data.text.parent_context = {
      title: 'Ambrosius', parts: [{ number: 3, unit: 'akt' }, { number: 3, unit: 'scene' }],
    };
    data.text.blocks = [{ type: 'poetry', lines: [['En rose', {}]], options: {}, anchor: 'poem' }];
    const html = renderToStaticMarkup(<LangContext.Provider value={lang}><TextPage {...data} lang={lang} /></LangContext.Provider>);
    expect(html).toContain(`/${lang}/text/act#embedded-${data.text.id}`);
    expect(html).toContain('id="embedded-poem"');
    expect(html).toContain('sidebar-note-editorial');
    expect(html.replace(/<[^>]+>/g, '')).toContain(`${from} Ambrosius, ${location}. ${label}`);
    const body = html.match(/<div class="text-content">([\s\S]*?)<\/div>/)[1];
    expect(body).not.toContain(label);
    expect(body).not.toContain('#embedded-');
    expect(html.split(`>${label}</a>`)).toHaveLength(2);
  });

  it('identifies the prose volume, its author and the printed pages of a guest poem', () => {
    const data = JSON.parse(JSON.stringify(textData));
    const bibliography = { authors: [{ name: 'Johanne Luise Heiberg' }], volume: '1', year: '1913' };
    data.work = { ...data.work, type: 'prose', title: 'Et Liv gjenoplevet i Erindringen', sources: { default: { bibliography } } };
    data.text.parent_text_id = 'chapter';
    data.text.parent_context = { title: 'I. 1812—1842', parts: [{ title: 'Johan Ludvig Heiberg' }] };
    data.text.source = { pages: '125' };
    const html = renderToStaticMarkup(<LangContext.Provider value="da"><TextPage {...data} lang="da" /></LangContext.Provider>);
    expect(html.replace(/<[^>]+>/g, '')).toContain(
      'Fra afsnittet »Johan Ludvig Heiberg« i Johanne Luise Heiberg: Et Liv gjenoplevet i Erindringen, bind 1 (1913), s. 125. Læs i sammenhæng'
    );
    expect(html).toContain(`/da/text/chapter#embedded-${data.text.id}`);
  });

  it('uses the work title for existing parent links without freshly built context metadata', () => {
    const data = JSON.parse(JSON.stringify(textData));
    data.text.parent_text_id = 'act';
    const html = renderToStaticMarkup(<LangContext.Provider value="da"><TextPage {...data} lang="da" /></LangContext.Provider>);
    expect(html.replace(/<[^>]+>/g, '')).toContain('Fra Gæa. Læs i sammenhæng');
  });

  it('uses the canonical anthology trail while retaining the text author', async () => {
    Client.text.mockResolvedValue(textData);
    Client.poet.mockResolvedValue(collection);
    const props = await TextPage.getInitialProps({
      query: { lang: 'da', textId: textData.text.id },
    });
    expect(Client.poet).toHaveBeenCalledWith(collection.id);
    expect(props.poet).toBe(poet);

    const html = renderToStaticMarkup(
      <LangContext.Provider value="da">
        <TextPage {...JSON.parse(JSON.stringify(props))} />
      </LangContext.Provider>
    );
    const breadcrumbs = html.match(/<nav\b[^>]*>(.*?)<\/nav>/)[1];
    expect(breadcrumbs).toContain('href="/da/works/antologierdk"');
    expect(breadcrumbs).toContain('Antologier');
    expect(breadcrumbs).not.toContain('/da/works/oehlenschlaeger');
    expect(breadcrumbs).toContain('/da/work/antologierdk/1845-1847-gaea');
    expect(breadcrumbs).toContain('/da/work/antologierdk/1845-gaea');
    expect(breadcrumbs).toContain('Digte af A. Oehlenschläger');
    expect(breadcrumbs).toContain('Sangens Echo');
  });

  it.each([undefined, poet.id])('reuses the author for a single-author work (%s)', async (poetId) => {
    Client.text.mockResolvedValue({
      ...textData,
      work: { id: 'digte', title: 'Digte', poet_id: poetId },
    });
    const props = await TextPage.getInitialProps({ query: { lang: 'da', textId: 'poem' } });
    expect(props.workPoet).toBe(poet);
    expect(Client.poet).not.toHaveBeenCalled();
  });

  it('preserves text API errors without fetching a breadcrumb owner', async () => {
    Client.text.mockResolvedValue({ error: { statusCode: 404 } });
    const props = await TextPage.getInitialProps({ query: { lang: 'da', textId: 'unknown' } });
    expect(props.error).toEqual({ statusCode: 404 });
    expect(Client.poet).not.toHaveBeenCalled();
  });

  it('shows the editorial label before a translation source under Forlæg', async () => {
    Client.text.mockResolvedValue({ ...textData, text: {
      ...textData.text,
      notes: [{ type: 'translation-source', editorial: true, content_lang: 'da',
        content_html: [['Gendigtning af Antonio Fogazzaros originaltekst.']] }],
    } });
    Client.poet.mockResolvedValue(collection);
    const props = await TextPage.getInitialProps({ query: { lang: 'da', textId: 'poem' } });
    const html = renderToStaticMarkup(
      <LangContext.Provider value="da"><TextPage {...JSON.parse(JSON.stringify(props))} /></LangContext.Provider>
    );
    const section = [...html.matchAll(/<section\b[^>]*>(.*?)<\/section>/g)]
      .map(match => match[1]).find(content => content.includes('>Forlæg<'));
    expect(section).toContain('>Kalliope<');
    expect(section).toContain('Gendigtning af Antonio Fogazzaros originaltekst.');
    expect(section.indexOf('>Kalliope<')).toBeLessThan(section.indexOf('Gendigtning af'));
  });

  it('renders edition, mention and translation citations with the same bibliography', async () => {
    const ref = {
      id: 'other', title: 'De to Røvere', poet: 'Adam Oehlenschläger', poetId: poet.id,
      work: 'Samlede Skrifter (1861)',
      citation: '<a poem="other">»De to Røvere«</a>, i: Adam Oehlenschläger: <i>Poetiske Skrifter</i>, udg. af F. L. Liebenberg, bd. 24, Kjøbenhavn: Forlaget, 1861, s. 353–356.',
    };
    Client.text.mockResolvedValue({ ...textData, work: { id: 'digte', title: 'Digte' }, text: {
      ...textData.text,
      source: { source: 'Adam Oehlenschläger: <i>Digte</i>, 1803.', pages: '10-12' },
      variants: [ref], refs: [ref], translations: [ref],
    } });
    const props = await TextPage.getInitialProps({ query: { lang: 'da', textId: 'poem' } });
    const html = renderToStaticMarkup(
      <LangContext.Provider value="da"><TextPage {...JSON.parse(JSON.stringify(props))} /></LangContext.Provider>
    );
    const sections = [...html.matchAll(/<section\b[^>]*>(.*?)<\/section>/g)].map(match => match[1]);
    const editions = sections.find(section => section.includes('Andre udgaver'));
    expect(editions).toContain('»De to Røvere«</a>, i: ');
    expect(editions).toContain('href="/da/text/other"');
    expect(editions).not.toContain('href="/da/works/oehlenschlaeger"');
    expect(editions).not.toContain('href="/da/works/liebenberg"');
    expect(editions).not.toContain('href="/da/work/oehlenschlaeger/bd24"');
    expect(editions).toContain('s. 353–356.');
    expect(editions).not.toContain('reference-metadata');
    const source = sections.find(section => section.includes('>Kilde<'));
    expect(source.replace(/<[^>]*>/g, '')).toContain('Adam Oehlenschläger: Digte, 1803, s. 10–12.');
    for (const heading of ['Omtalt i', 'Gendigtning']) {
      const section = sections.find(section => section.includes(heading));
      expect(section).toContain('»De to Røvere«</a>, i: ');
      expect(section.replace(/<[^>]*>/g, '')).toContain('Adam Oehlenschläger: »De to Røvere«');
      expect(section.match(/<a\b/g)).toHaveLength(1);
      expect(section).toContain('s. 353–356.');
      expect(section).toContain('bd. 24, Kjøbenhavn: Forlaget, 1861, s. 353–356.');
      expect(section).not.toContain('reference-metadata');
    }
  });

  it('prefixes translations with their poets, including anthology contributions and older references', async () => {
    Client.text.mockResolvedValue({ ...textData, text: {
      ...textData.text,
      translations: [
        {
          id: 'sagen-translation', title: 'Til en ung Pige',
          poet: 'Lyder Sagen', poetId: 'sagen',
          citation: '<a poem="sagen-translation">»Til en ung Pige«</a>, i: <i>Charis for 1803</i>, red. af K. L. Rahbek, 1803, s. 133.',
        },
        {
          id: 'schaldemose-translation', title: 'Til en Pige',
          poet: 'Frederik Schaldemose', poetId: 'schaldemose', work: 'Anakreon (1824)',
        },
      ],
    } });
    Client.poet.mockResolvedValue(collection);
    const props = await TextPage.getInitialProps({ query: { lang: 'da', textId: 'poem' } });
    const html = renderToStaticMarkup(
      <LangContext.Provider value="da"><TextPage {...JSON.parse(JSON.stringify(props))} /></LangContext.Provider>
    );
    const section = [...html.matchAll(/<section\b[^>]*>(.*?)<\/section>/g)]
      .map(match => match[1]).find(content => content.includes('>Gendigtninger<'));
    const sectionText = section.replace(/<[^>]*>/g, '');
    expect(sectionText).toContain('Lyder Sagen: »Til en ung Pige«, i: Charis for 1803');
    expect(sectionText).toContain('Frederik Schaldemose: »Til en Pige«');
    expect(sectionText).not.toContain('K. L. Rahbek: »');
    expect(section.match(/Frederik Schaldemose/g)).toHaveLength(1);
    expect(section).toContain('Anakreon (1824)');
  });

  it.each([
    { facsimile: null, facsimilePageCount: null, facsimilePages: [9, 12] },
    { facsimile: 'scan', facsimilePageCount: null, facsimilePages: [9, 12] },
    { facsimile: 'scan', facsimilePageCount: 12, facsimilePages: [] },
    { facsimile: 'scan', facsimilePageCount: 12, facsimilePages: [0, 1] },
    { facsimile: 'scan', facsimilePageCount: 12, facsimilePages: [13, 14] },
  ])('renders the text and external source without an available local facsimile (%j)', async facsimile => {
    const digitalUrl = 'https://www.digitale-sammlungen.de/en/view/bsb11939631?page=9';
    Client.text.mockResolvedValue({ ...textData, text: {
      ...textData.text,
      blocks: [{ type: 'poetry', lines: [['En linje fra digtet.']] }],
      source: {
        source: 'Friedrich Leopold Graf zu Stolberg: <i>Jamben</i>, 1784.',
        pages: '7-10', digitalUrl, ...facsimile,
      },
    } });
    Client.poet.mockResolvedValue(collection);
    const props = await TextPage.getInitialProps({ query: { lang: 'da', textId: 'poem' } });
    const html = renderToStaticMarkup(
      <LangContext.Provider value="da"><TextPage {...JSON.parse(JSON.stringify(props))} /></LangContext.Provider>
    );
    expect(html).toContain('En linje fra digtet.');
    expect(html).toContain(`href="${digitalUrl}"`);
    expect(html.replace(/<[^>]*>/g, '')).toContain('Jamben, 1784, s. 7–10.');
    expect(html).not.toContain('/static/facsimiles/');
  });

  it.each(['poet', 'person'])('omits bibliographic links in sources and facsimile captions (%s)', async attribute => {
    Client.text.mockResolvedValue({ ...textData, text: {
      ...textData.text,
      source: {
        source: `<a ${attribute}="oehlenschlaeger"><b>Adam Oehlenschläger</b></a>: <i>Digte</i>, udg. af <a poet="liebenberg">F. L. Liebenberg</a>, 1803.`,
        pages: '10-12',
        digitalUrl: 'https://www.kb.dk/source',
        facsimile: 'scan', facsimilePages: [1, 2], facsimilePageCount: 2,
      },
    } });
    Client.poet.mockResolvedValue(collection);
    const props = await TextPage.getInitialProps({ query: { lang: 'da', textId: 'poem' } });
    const html = renderToStaticMarkup(
      <LangContext.Provider value="da"><TextPage {...JSON.parse(JSON.stringify(props))} /></LangContext.Provider>
    );
    const sidebar = html.match(/<aside\b[^>]*>(.*?)<\/aside>/)[1];
    expect(sidebar).not.toContain('href="/da/works/oehlenschlaeger"');
    expect(sidebar.match(/<b>Adam Oehlenschläger<\/b>: <i>Digte<\/i>/g)).toHaveLength(2);
    expect(sidebar).not.toContain('href="/da/works/liebenberg"');
    expect(sidebar.match(/udg\. af F\. L\. Liebenberg/g)).toHaveLength(2);
    expect(sidebar).toContain('href="https://www.kb.dk/source"');
    expect(sidebar).toContain('s. 10–12.');
    expect(sidebar).toContain('/static/facsimiles/oehlenschlaeger/scan/t/000-w800.jpg');
  });
});
