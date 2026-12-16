import * as Client from '../common/client.js';
import CommonData from '../common/commondata.js';
import * as OpenGraph from '../common/opengraph.js';
import * as Sorting from '../common/sorting.js';
import _ from '../common/translations.js';
import { poetCrumbsWithTitle } from '../components/breadcrumbs.js';
import * as Links from '../components/links.js';
import { poetMenu } from '../components/menu.js';
import Page from '../components/page.js';
import PageLead from '../components/pagelead.js';
import { poetNameString } from '../components/poetname-helpers.js';
import PoetName from '../components/poetname.js';
import SectionedList from '../components/sectionedlist.js';
import ErrorPage from './error.js';

export const groupLines = (lines, type, contentLang) => {
  const groups = new Map();
  const languages = new Set();
  const lineIndexField = type === 'titles' ? 'index_title' : 'index_firstline';
  lines
    .filter((linePair) => linePair[lineIndexField] !== false)
    .forEach((linePair) => {
      let line, alternative;
      if (type === 'titles') {
        line = linePair.title;
        alternative = linePair.firstline;
      } else {
        line = linePair.firstline;
        alternative = linePair.title;
      }
      if (line == null || line.length == 0) {
        return;
      }
      line = line.replace(',', '').replace('!', '');
      if (line.length === 0) return;
      linePair.sortBy = line;
      linePair.sortByAlternative = alternative ?? '';
      const lang = linePair.lang ?? contentLang;
      languages.add(lang);
      const letter = Sorting.lineSectionTitleForLang(line, lang);
      const array = groups.get(letter) ?? [];
      array.push(linePair);
      groups.set(letter, array);
    });
  // A multilingual index still needs a single consistent order across sections.
  const sortedGroups = [];
  const indexLang = languages.size === 1 ? [...languages][0] : contentLang;
  const headings = new Intl.Collator(Sorting.localeForLang(indexLang));
  groups.forEach((group, key) => {
    const firstLang = group[0].lang ?? contentLang;
    const groupLang = group.every(item => (item.lang ?? contentLang) === firstLang)
      ? firstLang
      : indexLang;
    sortedGroups.push({
      title: key,
      items: group.sort(Sorting.linesPairsByLineForLang(groupLang)),
    });
  });
  return sortedGroups.sort((a, b) => headings.compare(a.title, b.title));
};

const TextsPage = (props) => {
  const { lang, poet, type, groups, error } = props;

  if (error) {
    return <ErrorPage error={error} lang={lang} message="Ukendt digter" />;
  }

  let sections = [];
  groups.forEach((group) => {
    const items = group.items.map((lines) => {
      const url = Links.textURL(lang, lines.id);
      let line = lines[type === 'titles' ? 'title' : 'firstline'];
      let alternative = lines[type === 'titles' ? 'firstline' : 'title'];
      let renderedAlternative = null;
      let isNonUnique =
        lines[
          type === 'titles' ? 'non_unique_indextitle' : 'non_unique_firstline'
        ];
      if (isNonUnique != null && alternative != null) {
        renderedAlternative = (
          <span style={{ color: CommonData.lightLinkColor }}>
            {' '}
            [{alternative}]
          </span>
        );
      }
      return {
        id: lines.id,
        url: url,
        searchText: line,
        html: (
          <span>
            {line}
            {renderedAlternative}
          </span>
        ),
      };
    });
    sections.push({ title: group.title, items });
  });

  let renderedGroups = <SectionedList sections={sections} keyboardNavigation />;

  const lastCrumbTitle =
    type === 'titles' ? _('Titler', lang) : _('Førstelinjer', lang);
  const lead =
    type === 'titles' ? (
      <PageLead>
        {_(
          'Alle digte af {poetName} på Kalliope ordnet alfabetisk efter titel.',
          lang,
          { poetName: poetNameString(poet, false, false, lang) }
        )}
      </PageLead>
    ) : (
      <PageLead>
        {_(
          'Alle digte af {poetName} på Kalliope ordnet alfabetisk efter tekstens første linje. Listen kan bruges til at finde et digt, når titlen er ukendt.',
          lang,
          { poetName: poetNameString(poet, false, false, lang) }
        )}
      </PageLead>
    );

  return (
    <Page
      headTitle={`${lastCrumbTitle} - ${poetNameString(poet)} - Kalliope`}
      ogTitle={poetNameString(poet, false, false)}
      ogImage={OpenGraph.poetImage(poet)}
      requestPath={`/${lang}/texts/${poet.id}/${type}`}
      crumbs={poetCrumbsWithTitle(lang, poet, lastCrumbTitle)}
      pageTitle={<PoetName poet={poet} includePeriod />}
      menuItems={poetMenu(poet)}
      poet={poet}
      selectedMenuItem={type}>
      {lead}
      {renderedGroups}
    </Page>
  );
};

TextsPage.getInitialProps = async ({ query: { lang, poetId, type } }) => {
  const json = await Client.texts(poetId);
  return {
    lang,
    poet: json.poet,
    // Reuse the loaded order during hydration: collation differs across runtimes.
    groups:
      json.error != null ? [] : groupLines(json.lines, type, json.poet.lang),
    error: json.error,
    type,
  };
};

export default TextsPage;
