import Paratext from '../components/paratext.js';
import TitleBlock from '../components/titleblock.js';
import * as Client from '../common/client.js';
import * as OpenGraph from '../common/opengraph.js';
import _ from '../common/translations.js';
import { workCrumbs } from '../components/breadcrumbs.js';
import { formattedDate } from '../components/formatteddate.js';
import FacsimileLink from '../components/facsimilelink.js';
import * as Links from '../components/links.js';
import { poetMenu } from '../components/menu.js';
import Note from '../components/note.js';
import Page from '../components/page.js';
import { poetNameString } from '../components/poetname-helpers.js';
import PoetName from '../components/poetname.js';
import SidebarMiniHeading from '../components/sidebarminiheading.js';
import SidebarPictures from '../components/sidebarpictures.js';
import SidebarSplit from '../components/sidebarsplit.js';
import Source from '../components/source.js';
import Stack from '../components/stack.js';
import SubHeading from '../components/subheading.js';
import TextContent from '../components/textcontent.js';
import TOC from '../components/toc.js';
import WorkName, { workTitleString } from '../components/workname.js';
import WorksList from '../components/workslist.js';
import WorkSubtitles from '../components/worksubtitles.js';
import ErrorPage from './error.js';

const WorkPage = (props) => {
  const {
    lang,
    poet,
    work,
    notes,
    paratexts = [],
    errata = [],
    pictures,
    toc,
    subworks,
    modified,
    prev,
    next,
    error,
  } = props;

  if (error) {
    return <ErrorPage error={error} lang={lang} message="Ukendt værk" />;
  }
  const requestPath = `/${lang}/work/${poet.id}/${work.id}`;

  const facsimileCredits = [...new Set(
    Object.values(work.sources ?? {}).map(source => source.facsimileBy).filter(Boolean)
  )];
  const sources = Object.entries(work.sources ?? {}).filter(
    ([, source]) =>
      source.errataOnly !== true && (
        (source.source != null && source.source.length > 0) ||
        source.digitalUrl != null
      )
  );
  const renderedSources = sources.length > 0 ? (
    <Note type="source">
      <SidebarMiniHeading>{_('Kilde', lang)}</SidebarMiniHeading>
      <Stack spacing="10px">
        {sources.map(([sourceId, source]) => (
          <Source
            key={sourceId}
            contentHtml={[[source.source ?? '', { html: true }]]}
            href={source.digitalUrl}
            lang={lang}
          />
        ))}
      </Stack>
    </Note>
  ) : null;

  const renderedNotes = notes.map((note, i) => {
    return (
      <Note key={'note' + i} type={note.type} editorial={note.editorial}>
        <TextContent
          contentHtml={note.content_html}
          contentLang={note.content_lang}
        />
      </Note>
    );
  });
  const renderedErrata = errata.map((entry, index) => (
    <Note key={`errata-${index}`} type="errata" editorial>
      {entry.status === 'reviewed' ? '' : 'Teksten er rettet efter '}
      <FacsimileLink
        poetId={entry.facsimilePoetId ?? poet.id}
        facsimile={entry.facsimile}
        pageCount={entry.facsimilePageCount}
        firstPage={entry.facsimilePages[0]}>
        {entry.status === 'reviewed' ? 'Rettelseslisten' : 'rettelseslisten'}
      </FacsimileLink>
      {entry.sourceVolume != null || entry.pages !== '[upagineret]' ? (
        <>
          {' ('}
          {entry.sourceVolume != null ? <>bind {entry.sourceVolume}</> : null}
          {entry.pages !== '[upagineret]' ? (
            <>{entry.sourceVolume != null ? ', ' : ''}s. {entry.pages.replace(/-/g, '–')}</>
          ) : null}
          {')'}
        </>
      ) : null}
      {entry.status === 'reviewed'
        ? ' er gennemgået; ingen sikre rettelser berører de gengivne tekster.'
        : '.'}
    </Note>
  ));

  const renderedPictures = <SidebarPictures pictures={pictures} lang={lang} work={work} />;
  const completedStatus =
    work.status === 'incomplete' && work.id !== 'andre' ? (
      <div>
        Kalliopes udgave af <WorkName work={work} cursive={true} lang={lang} />{' '}
        er endnu ikke fuldstændig.
      </div>
    ) : null;
  const modifiedDate =
    modified != null ? (
      <div className="modified">
        {_('Sidst ændret', lang)} {formattedDate(modified, lang)}.
      </div>
    ) : null;
  let sidebar = null;
  if (
    renderedSources != null ||
    pictures.length > 0 ||
    notes.length > 0 ||
    paratexts.length > 0 ||
    errata.length > 0 ||
    facsimileCredits.length > 0 ||
    completedStatus != null ||
    modifiedDate != null
  ) {
    sidebar = (
      <div>
        <Stack spacing="20px">
          {renderedSources}
          {renderedPictures}
          {paratexts.map((entry, index) => (
            <Paratext key={index} entry={entry} poetId={poet.id} />
          ))}
          {renderedNotes}
          {renderedErrata}
          {facsimileCredits.map(name => (
            <Note key={name} editorial>Faksimile fremstillet af {name}.</Note>
          ))}
          {completedStatus}
          {modifiedDate}
        </Stack>
      </div>
    );
  }
  let table = null;
  let ogDescription = null;
  if (toc != null && toc.length > 0) {
    table = <TOC toc={toc} lang={lang} />;
    ogDescription = toc.map((part) => part.title).join(', ');
  } else if (subworks != null && subworks.length > 0) {
    table = <WorksList lang={lang} poet={poet} works={subworks} preserveOrder />;
    ogDescription = subworks
      .map((part) => part.toctitle.title)
      .join(', ');
  } else {
    table = (
      <div className="nodata">
        <i>Kalliope indeholder endnu ingen tekster fra dette værk.</i>
      </div>
    );
  }

  let paging = {};
  if (prev != null) {
    paging.prev = {
      url: Links.workURL(lang, poet.id, prev.id),
      title: workTitleString(prev, lang),
    };
  }
  if (next != null) {
    paging.next = {
      url: Links.workURL(lang, poet.id, next.id),
      title: workTitleString(next, lang),
    };
  }

  return (
    <Page
      debug={{ ...props, kind: 'work' }}
      headTitle={`${workTitleString(work, lang)} - ${poetNameString(
        poet,
        false,
        false,
        lang
      )} - Kalliope`}
      ogTitle={
        poetNameString(poet, false, false, lang) +
        ': ' +
        workTitleString(work, lang)
      }
      ogImage={OpenGraph.poetImage(poet)}
      ogDescription={ogDescription}
      requestPath={`/${lang}/works/${poet.id}`}
      crumbs={workCrumbs(lang, poet, work)}
      pageTitle={<PoetName poet={poet} includePeriod />}
      pageSubtitle={_('Værker', lang)}
      paging={paging}
      menuItems={poetMenu(poet)}
      poet={poet}
      selectedMenuItem="works">
      <SidebarSplit sidebar={sidebar}>
        <div>
          {work.title_block != null ? <TitleBlock parts={work.title_block} lang={lang} /> : <SubHeading>
            <WorkName work={work} lang={lang} />
            <WorkSubtitles work={work} lang={lang} />
          </SubHeading>}
          {table}
          <style jsx>{`
            :global(.nodata) {
              padding: 30px 0;
            }
            .modified {
              color: #777;
              font-size: 0.9em;
            }
          `}</style>
        </div>
      </SidebarSplit>
    </Page>
  );
};

WorkPage.getInitialProps = async ({ query: { lang, poetId, workId } }) => {
  const json = await Client.work(poetId, workId);
  return {
    lang,
    poet: json.poet,
    work: json.work,
    toc: json.toc,
    subworks: json.subworks,
    notes: json.notes,
    paratexts: json.paratexts ?? [],
    errata: json.errata,
    pictures: json.pictures,
    modified: json.modified,
    prev: json.prev,
    next: json.next,
    error: json.error,
  };
};

export default WorkPage;
