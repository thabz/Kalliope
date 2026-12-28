import Link from 'next/link';
import { textURL } from '../components/links.js';
import * as Client from '../common/client.js';
import * as OpenGraph from '../common/opengraph.js';
import { translatePlace } from '../common/place-names.js';
import _ from '../common/translations.js';
import { poetCrumbsWithTitle } from '../components/breadcrumbs.js';
import ExternalIdentifierLinks from '../components/external-identifier-links.js';
import { FootnoteContainer, FootnoteList } from '../components/footnotes.js';
import {
  extractYear,
  formattedAge,
  formattedDate,
  formatYearEra,
} from '../components/formatteddate.js';
import { poetMenu } from '../components/menu.js';
import Page from '../components/page.js';
import Picture from '../components/picture.js';
import { poetNameString } from '../components/poetname-helpers.js';
import PoetName from '../components/poetname.js';
import SidebarMiniHeading from '../components/sidebarminiheading.js';
import SidebarSplit from '../components/sidebarsplit.js';
import SplitWhenSmall from '../components/split-when-small.js';
import Source from '../components/source.js';
import TextContent from '../components/textcontent.js';
import TwoColumns from '../components/twocolumns.js';
import ErrorPage from './error.js';

const dateAndPlace = (datePlace, lang, age) => {
  if (datePlace == null) {
    return _('Ukendt år', lang);
  }
  let result = [];
  if (datePlace.date === '?') {
    result.push(_('Ukendt år', lang));
  } else {
    result.push(formattedDate(datePlace.date, lang));
  }
  if (datePlace.place != null) {
    result.push(
      <span key="place">{', ' + translatePlace(datePlace.place, lang)}</span>
    );
  }
  if (age != null) {
    result.push(<span key="age"> {age}</span>);
  }
  return result;
};

const PersonMetaLine = ({ label, value }) => {
  if (value == null) {
    return null;
  }
  const styles = {
    item: {
      marginBottom: '22px',
    },
  };
  return (
    <div style={styles.item}>
      <SidebarMiniHeading>{label}</SidebarMiniHeading>
      <div>{value}</div>
    </div>
  );
};

const DebutLink = ({ debut, lang }) => (
  <Link href={textURL(lang, debut.id)}>{debut.title}</Link>
);

export const PersonMeta = ({ poet, lang }) => {
  if (poet.type === 'collection') {
    return null;
  }
  const name = <PoetName poet={poet} />;
  const pseudonymCount = poet.name.pseudonym?.split(',')
    .filter(name => name.trim().length > 0).length ?? 0;

  // Age when dead
  let age = formattedAge(poet.period, lang);

  let born = poet.period == null ? null : dateAndPlace(poet.period.born, lang);
  let baptized =
    poet.period?.baptized == null
      ? null
      : dateAndPlace(poet.period.baptized, lang);
  let dead =
    poet.period == null ? null : dateAndPlace(poet.period.dead, lang, age);

  const christened =
    poet.name.christened == null ? poet.name.realname : poet.name.christened;
  let coronationMetaLine = null;
  if (poet.period != null && poet.period.coronation != null) {
    const coronation =
      poet.period == null ? null : dateAndPlace(poet.period.coronation, lang);
    coronationMetaLine = (
      <PersonMetaLine value={coronation} label={_('Tiltrådt', lang)} />
    );
  }
  return (
    <div>
      <PersonMetaLine value={name} label={_('Navn', lang)} />
      <PersonMetaLine
        value={poet.name.fullname}
        label={_('Fulde navn', lang)}
      />
      <PersonMetaLine value={christened} label={_('Døbenavn', lang)} />
      <PersonMetaLine
        value={poet.name.pseudonym}
        label={_(pseudonymCount > 1 ? 'Pseudonymer' : 'Pseudonym', lang)}
      />
      <PersonMetaLine value={born} label={_('Født', lang)} />
      <PersonMetaLine value={baptized} label={_('Døbt', lang)} />
      {(poet.debuts ?? []).map(debut => (
        <PersonMetaLine
          key={debut.id}
          label={_('Litterær debut', lang)}
          value={<>
            <DebutLink debut={debut} lang={lang} />
            {debut.date != null ? <> · {formattedDate(debut.date, lang)}</> : null}
          </>}
        />
      ))}
      {coronationMetaLine}
      <PersonMetaLine value={dead} label={_('Død', lang)} />
    </div>
  );
};

export const PersonPortrait = ({ portraits, poet, lang }) => {
  if (poet.has_portraits !== true || portraits == null || portraits.length === 0) {
    return null;
  }
  const primaryIndex = portraits.findIndex(p => p.primary === true);
  const startIndex = primaryIndex === -1 ? 0 : primaryIndex;
  return (
    <Picture
      pictures={portraits}
      startIndex={startIndex}
      lang={lang}
      contentLang={portraits[startIndex].content_lang ?? 'da'}
    />
  );
};

const Timeline = ({ timeline, lang }) => {
  if (timeline.length === 0) {
    return null;
  }
  let prevYearNumeric = null;
  const items = timeline.map((item, i) => {
    const [curYearFormatted, curYearNumeric, x, bce] = extractYear(item.date);
    let year = null;
    if (prevYearNumeric !== curYearNumeric) {
      year = formatYearEra(curYearFormatted, bce ? 'bce' : null, lang);
    }
    prevYearNumeric = curYearNumeric;

    let html = null;
    if (item.type === 'debut') {
      html = <>{_('Litterær debut', lang)} · <DebutLink debut={item.debut} lang={lang} /></>;
    } else if (item.type === 'image' && item.src != null) {
      const picture = {
        ...item,
        lang: lang,
      };
      html = (
        <div style={{ paddingTop: '0.37em' }}>
          <Picture
            pictures={[picture]}
            lang={lang}
            contentLang={picture.content_lang || 'da'}
          />
        </div>
      );
    } else {
      html = (
        <TextContent
          contentHtml={item.content_html}
          contentLang={item.content_lang}
          lang={lang}
        />
      );
    }

    return (
      <div
        key={i}
        style={{
          marginBottom: '10px',
          breakInside: 'avoid',
          lineHeight: '22px',
        }}>
        <div style={{ float: 'left', fontSize: '15px' }}>
          {year == null ? null : year}
        </div>
        <div
          style={{
            marginLeft: '50px',
            fontSize: '16px',
            color: item.is_history_item ? '#666' : 'black',
          }}>
          {html}
        </div>
      </div>
    );
  });
  return (
    <div className="timeline">
      <TwoColumns>{items}</TwoColumns>
    </div>
  );
};

const BiographySources = ({ sources, lang }) => {
  if (sources == null || sources.length === 0) {
    return null;
  }
  return (
    <footer className="biography-sources" aria-label={_('Kilde', lang)}>
      {sources.map((source, index) => (
        <div className="source" key={index}>
          <Source
            contentHtml={source.content_html}
            href={source.href}
            lang={lang}
          />
        </div>
      ))}
      <style jsx>{`
        .biography-sources {
          margin-bottom: 40px;
          font-size: 0.8em;
          text-align: right;
        }
        .source {
          margin-top: 0.6em;
        }
      `}</style>
    </footer>
  );
};

export const BiographyContent = ({ biography, lang }) => (
  <FootnoteContainer>
    <TextContent
      contentHtml={biography.content_html}
      contentLang={biography.content_lang}
      lang={lang}
      className="bio-text"
    />
    <FootnoteList />
    <BiographySources sources={biography.sources} lang={lang} />
  </FootnoteContainer>
);

const BioPage = (props) => {
  const {
    lang,
    poet,
    portraits,
    biographies,
    timeline,
    identifiers,
    error,
  } = props;

  if (error) {
    return <ErrorPage error={error} lang={lang} message="Ukendt person" />;
  }
  const sidebarItems = (
    <SplitWhenSmall key="first-and-on">
      <PersonMeta poet={poet} lang={lang} />
      <div style={{ width: '100%', marginTop: '40px' }}>
        <PersonPortrait poet={poet} portraits={portraits} lang={lang} />
        <ExternalIdentifierLinks
          identifiers={identifiers}
          lang={lang}
          category="authority"
        />
      </div>
    </SplitWhenSmall>
  );

  return (
    <Page
      debug={{ ...props, kind: 'bio' }}
      headTitle={`${_('Biografi', lang)} - ${poetNameString(poet)} - Kalliope`}
      ogTitle={poetNameString(poet, false, false) + ' ' + _('biografi', lang)}
      ogImage={OpenGraph.poetImage(poet)}
      ogDescription={OpenGraph.trimmedDescription(
        biographies[0]?.content_html
      )}
      requestPath={`/${lang}/bio/${poet.id}`}
      crumbs={poetCrumbsWithTitle(lang, poet, _('Biografi', lang))}
      pageTitle={<PoetName poet={poet} includePeriod />}
      pageSubtitle={_('Biografi', lang)}
      menuItems={poetMenu(poet)}
      poet={poet}
      selectedMenuItem="bio">
      <SidebarSplit sidebar={sidebarItems} sidebarOnTopWhenSplit={true}>
        <div style={{ lineHeight: '1.6' }}>
          {biographies.map((biography, index) => (
            <div className="biography" key={index}>
              <BiographyContent biography={biography} lang={lang} />
            </div>
          ))}
          <Timeline timeline={timeline} lang={lang} />
          <style jsx>{`
            .biography {
              margin-bottom: 40px;
            }
            .biography + .biography {
              border-top: 1px solid #666;
              padding-top: 30px;
            }
          `}</style>
        </div>
      </SidebarSplit>
    </Page>
  );
};

BioPage.getInitialProps = async ({ query: { lang, poetId } }) => {
  const json = await Client.bio(poetId);
  return {
    lang,
    portraits: json.portraits,
    poet: json.poet,
    biographies: json.biographies ?? [],
    timeline: json.timeline,
    identifiers: json.identifiers,
    error: json.error,
  };
};

export default BioPage;
