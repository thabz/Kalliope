import TitleBlock from '../components/titleblock.js';
import EmbeddedContextNote from '../components/embedded-context-note.js';
import Link from 'next/link';
import Router from 'next/router';
import { Fragment, useContext, useEffect } from 'react';
import * as Client from '../common/client.js';
import LangContext from '../common/LangContext.js';
import * as OpenGraph from '../common/opengraph.js';
import { pluralize } from '../common/strings.js';
import { appendSourcePages, removeBibliographyLinks, removeSourcePoetLinks } from '../common/source-reference.js';
import _ from '../common/translations.js';
import { textCrumbs } from '../components/breadcrumbs.js';
import { FootnoteContainer, FootnoteList } from '../components/footnotes.js';
import HelpKalliope from '../components/helpkalliope.js';
import * as Links from '../components/links.js';
import { poetMenu } from '../components/menu.js';
import InlineLabel from '../components/inline-label.js';
import Note from '../components/note.js';
import SidebarMiniHeading from '../components/sidebarminiheading.js';
import Page from '../components/page.js';
import { poetNameString } from '../components/poetname-helpers.js';
import PoetName from '../components/poetname.js';
import SidebarPictures from '../components/sidebarpictures.js';
import SidebarSplit from '../components/sidebarsplit.js';
import Source from '../components/source.js';
import Stack from '../components/stack.js';
import TextContent, { TextInline } from '../components/textcontent.js';
import TextName, { textLinkTitleString } from '../components/textname.js';
import TOC from '../components/toc.js';
import { workTitleString } from '../components/workname.js';
import WrapNonEmpty from '../components/wrapnonempty.js';
import ErrorPage from './error.js';

const Bladrer = (props) => {
  const { target, left, right } = props;
  const lang = useContext(LangContext);

  if (target == null) {
    return null;
  }
  const onClick = (e) => {
    const url = Links.textURL(lang, target.id);
    Router.push(url);
    window.scrollTo(0, 0);
    e.preventDefault();
  };
  const style = left === true ? 'left: -20px;' : 'right: -20px;';
  return (
    <div onClick={onClick} title={'Gå til ' + target.title} className="bladrer">
      <style jsx>{`
        div.bladrer {
          display: none;
        }

        @media (max-width: 480px) {
          div.bladrer {
            display: block;
            position: absolute;
            ${style}
            width: 40px;
            bottom: 0;
            top: 0;
          }
        }
      `}</style>
    </div>
  );
};

const publicationLabels = (text, lang) => {
  const labels = [];
  if (text.first_print === true) labels.push(_('Førstetryk', lang));
  if (text.debut === true) labels.push(_('Debut', lang));
  return labels.map(label => (
    <Fragment key={label}>{' '}<InlineLabel>{label}</InlineLabel></Fragment>
  ));
};

const Refs = ({ refs, contentLang, currentPoetId, spacing = '16px', showPoet = false }) => {
  const lang = useContext(LangContext);
  const renderedRefs = refs.map((ref, i) => {
    if (Array.isArray(ref)) {
      return (
        <div className="reference" key={i}>
          <TextContent contentHtml={ref} contentLang={contentLang} />
        </div>
      );
    }

    const flags = publicationLabels(ref, lang);
    const poetPrefix = showPoet === true && ref.poet != null && ref.poet.trim().length > 0
      ? `${ref.poet}: `
      : null;
    if (ref.citation != null) {
      return (
        <div className="reference" key={ref.id}>
          {poetPrefix}
          <TextInline contentHtml={[[removeSourcePoetLinks(ref.citation, currentPoetId), { html: true }]]} />
          {flags}
        </div>
      );
    }

    const metadata = [];
    if (poetPrefix == null && ref.poetId !== currentPoetId) {
      metadata.push(ref.poet);
    }
    if (ref.work != null) {
      metadata.push(ref.work);
    }

    return (
      <div className="reference" key={ref.id}>
        {poetPrefix}
        <Link
          href={Links.textURL(lang, ref.id)}
          className="reference-title">
          »{ref.title}«
        </Link>
        {metadata.length > 0 ? (
          <div className="reference-metadata">
            <span>{metadata.join(' · ')}</span>
            {flags}
          </div>
        ) : flags}
      </div>
    );
  });

  return (
    <div className="refs">
      <Stack spacing={spacing}>{renderedRefs}</Stack>
      <style jsx>{`
        :global(a.reference-title) {
          display: inline-block;
          hyphens: none;
          overflow-wrap: break-word;
        }
        .reference-metadata {
          margin-top: 2px;
        }
        .reference-metadata > span {
          color: #777;
          font-size: 0.9em;
        }
        @media print {
          .refs {
            display: none;
          }
        }
      `}</style>
    </div>
  );
};

const Continuation = ({ series, lang }) => {
  const link = target => (
    <Link href={Links.textURL(lang, target.id)}>
      {target.issue == null ? target.title : _('nr. {number}', lang, { number: target.issue })}
    </Link>
  );
  return (
    <MetadataGroup title={_('Fortsættelse', lang)}>
      <div>
        {_('Afsnit {part} af {total}.', lang, { part: series.part, total: series.total })}
        {series.prev != null ? <> {_('Fortsættelse fra', lang)} {link(series.prev)}.</> : null}
        {series.next != null ? <> {_('Fortsættes i', lang)} {link(series.next)}.</> : null}
      </div>
    </MetadataGroup>
  );
};

const MetadataGroup = ({ title, children, printHidden = false }) => {
  if (children == null) {
    return null;
  }
  const className = `metadata-group${printHidden ? ' print-hidden' : ''}`;
  return (
    <section className={className}>
      <SidebarMiniHeading>{title}</SidebarMiniHeading>
      {children}
      <style jsx>{`
        .metadata-group {
          margin-bottom: 22px;
        }
        .metadata-group:last-child {
          margin-bottom: 0;
        }
        .metadata-group :global(a) {
          hyphens: none;
          overflow-wrap: break-word;
        }
        .metadata-group :global(p.digital-source) {
          margin-top: 10px;
          margin-bottom: 0;
        }
        @media print {
          .metadata-group.print-hidden {
            display: none;
          }
        }
      `}</style>
    </section>
  );
};

const KeywordLink = ({ keyword, lang }) => {
  let url = null;
  switch (keyword.type) {
    case 'keyword':
      url = Links.keywordURL(lang, keyword.id);
      break;
    case 'poet':
      url = Links.poetURL(lang, keyword.id);
      break;
    case 'subject':
      return null;
  }
  return (
    <span>
      <Link href={url} className="keyword-link" title={keyword.title}>
        {keyword.title}
      </Link>
      <style jsx>{`
        :global(a.keyword-link) {
          display: inline-block;
          background-color: hsla(353, 43%, 95%, 1);
          padding: 1px 5px;
          border-radius: 4px;
          margin: 0 4px 2px 0;
        }
      `}</style>
    </span>
  );
};

const RelatedDateTexts = ({ texts, lang }) => {
  if (texts.length === 0) {
    return null;
  }
  return (
    <div className="related-date-texts">
      {texts.map((text, i) => {
        const separator =
          i === texts.length - 1
            ? ''
            : i === texts.length - 2
            ? ` ${_('og', lang)} `
            : ', ';
        return (
          <span key={text.id}>
            {text.poetName}:
            <Link href={Links.textURL(lang, text.id)}>»{text.title}«</Link>
            {separator}
          </span>
        );
      })}{' '}
      {_('knytter sig til samme dato.', lang)}
      <style jsx>{`
        .related-date-texts {
          margin-bottom: 30px;
        }
      `}</style>
    </div>
  );
};

const TextHeading = ({ text }) => {
  if (text.title_block != null) return <TitleBlock parts={text.title_block} lang={text.content_lang} />;
  const chapter = text.chapter;
  const className = chapter == null ? 'text-heading' : 'text-heading chapter';

  const subtitles = (text.subtitles || []).map((t, i) => {
    return (
      <h4 key={'sub' + i} style={{ lineHeight: '1.6' }}>
        <TextContent contentHtml={t} contentLang={text.content_lang} />
      </h4>
    );
  });
  let suptitles = (text.suptitles || []).map((t, i) => {
    return (
      <h4 key={'sup' + i} style={{ lineHeight: '1.6' }} className="suptitle">
        <TextContent contentHtml={t} contentLang={text.content_lang} />
      </h4>
    );
  });

  return (
    <div className={className}>
      <Stack spacing="15px">
        {chapter == null ? <WrapNonEmpty>{suptitles}</WrapNonEmpty> :
          <div className="chapter-label">{chapter.label}</div>}
        <h2>
          {chapter == null ? <TextName text={text} renderMarkup /> : chapter.number}
        </h2>
        <WrapNonEmpty>{subtitles}</WrapNonEmpty>
      </Stack>
      <style jsx>{`
        .chapter {
          text-align: center;
        }
        .chapter-label {
          font-size: 0.8em;
          letter-spacing: 0.14em;
          text-transform: uppercase;
        }
        .text-heading.chapter :global(h2) {
          font-style: normal;
        }
        .text-heading :global(h2) {
          line-height: 1.6;
          font-size: 1.4em;
          font-weight: normal;
          font-style: italic;
          margin: 0;
          padding: 0;
        }
        .text-heading :global(h4) {
          font-size: 1.05em;
          line-height: 1.6;
          font-weight: normal;
          margin: 0;
          padding: 0;
        }
        .text-heading {
          margin-bottom: 60px;
        }
        .text-heading.poem {
          margin-left: 1.5em;
        }
      `}</style>
    </div>
  );
};

const TextPage = (props) => {
  useEffect(() => {
    if (typeof location !== undefined) {
      const hash = location.hash;
      if (hash != null && hash.length > 0) {
        location.href = hash;
      }
    }
  }, []);

  const {
    lang,
    highlight,
    poet,
    workPoet,
    work,
    prev,
    next,
    text,
    section_titles,
    error,
  } = props;

  if (error) {
    return <ErrorPage error={error} lang={lang} message="Ukendt tekst" />;
  }

  let paging = {};
  if (prev != null) {
    paging.prev = {
      url: Links.textURL(lang, prev.id),
      title: prev.title,
    };
  }
  if (next != null) {
    paging.next = {
      url: Links.textURL(lang, next.id),
      title: next.title,
    };
  }

  const renderNotes = (items, keyPrefix) =>
    items
      .filter((note) => note.type !== 'unknown-original')
      .map((note, i) => {
        return (
          <Note key={keyPrefix + i} type={note.type} editorial={note.editorial}>
            <TextContent
              contentHtml={note.content_html}
              contentLang={note.content_lang}
            />
          </Note>
        );
      });

  const translationSourceNotes = renderNotes(
    text.notes.filter((note) => note.type === 'translation-source'),
    'translation-source'
  );
  const notes = renderNotes(
    text.notes.filter((note) => note.type !== 'translation-source'),
    'note'
  );

  if (text.parent_text_id != null) {
    notes.unshift(<EmbeddedContextNote key="embedded-context" text={text} work={work} lang={lang} />);
  }

  text.notes
    .filter(
      (note) =>
        note.type === 'unknown-original' && note.unknownOriginalBy != null
    )
    .map((note, i) => {
      const originalPoet = note.unknownOriginalBy;
      if (originalPoet == null) {
        return null;
      }
      const html = _(
        `Oversættelse af et ukendt digt af <a poet="{poetId}">{poetName}</a>.`,
        lang,
        {
          poetId: originalPoet.id,
          poetName: poetNameString(originalPoet, false, true, lang),
        }
      );
      return (
        <Note key={'unknown' + i} type={'unknown-original'} editorial={note.editorial}>
          <>
            <TextContent
              contentHtml={[[html, { html: true }]]}
              contentLang={lang}
            />
            <HelpKalliope unknownOriginalBy={originalPoet} lang={lang} />
          </>
        </Note>
      );
    })
    .filter((x) => x != null)
    .forEach((element) => {
      notes.push(element);
    });

  let sourceText = '';
  const flags = publicationLabels(text, lang);
  let renderedSource = flags.length > 0 ? flags : null;
  if (text.source != null) {
    const source = text.source;
    if (source.source != null && source.source.length > 0) {
      sourceText = appendSourcePages(removeBibliographyLinks(source.source), source.pages);
    }
    if (sourceText.length > 0 || source.digitalUrl != null) {
      renderedSource = (
        <Source
          contentHtml={sourceText.length > 0 ? [[sourceText, { html: true }]] : null}
          href={source.digitalUrl}
          lang={lang}>
          {flags}
        </Source>
      );
    }
  }

  let textPictures = [...text.pictures];

  const firstPageNumber = text.source?.facsimilePages?.[0];
  const facsimilePageCount = text.source?.facsimilePageCount;
  if (
    text.source?.facsimile != null &&
    Number.isInteger(firstPageNumber) &&
    Number.isInteger(facsimilePageCount) &&
    firstPageNumber >= 1 &&
    firstPageNumber <= facsimilePageCount
  ) {
    function pad(num, size) {
      var s = num + '';
      while (s.length < size) s = '0' + s;
      return s;
    }
    let facsimilePictures = [];
    const facsimilePoetId = text.source.facsimilePoetId ?? poet.id;
    const srcPrefix = `https://kalliope.org/static/facsimiles/${facsimilePoetId}/${text.source.facsimile}`;
    for (let i = 0; i < facsimilePageCount; i++) {
      facsimilePictures.push({
        src: srcPrefix + '/' + pad(i, 3) + '.jpg',
        content_html: [[sourceText, { html: true }]],
        content_lang: 'da',
      });
    }
    facsimilePictures[firstPageNumber - 1].miniature_content_html = [
      [sourceText, { html: true }],
    ];
    textPictures.push({
      key: 'facsimile' + firstPageNumber,
      pictures: facsimilePictures,
      startIndex: firstPageNumber - 1,
      lang: 'da',
      contentLang: 'da',
    });
  }

  const renderedPictures =
    textPictures.length > 0 ? (
      <div>
        <SidebarPictures pictures={textPictures} lang={lang} />
      </div>
    ) : null;

  let renderedKeywords = null;
  if (text.keywords.length > 0) {
    const list = text.keywords.map((k) => {
      return <KeywordLink keyword={k} lang={lang} key={k.id} />;
    });
    renderedKeywords = (
      <div style={{ marginTop: '30px', marginBottom: '30px' }}>{list}</div>
    );
  }

  const noteCount = notes.length + (text.footnotes_count || 0);
  const noteHeading = _(pluralize(noteCount, 'Note', 'Noter'), lang);
  const translationsHeading = _(
    pluralize(
      (text.translations || []).length,
      'Gendigtning',
      'Gendigtninger'
    ),
    lang
  );
  const hasAboutText =
    translationSourceNotes.length > 0 ||
    renderedSource != null ||
    notes.length > 0 ||
    text.has_footnotes ||
    text.refs.length > 0 ||
    (text.translations || []).length > 0 ||
    text.variants.length > 0;
  const renderedNotes =
    notes.length > 0 || text.has_footnotes ? (
      <MetadataGroup title={noteHeading}>
        {notes}
        <FootnoteList />
      </MetadataGroup>
    ) : null;
  const renderedTextMetadata = hasAboutText ? (
    <>
      {translationSourceNotes.length > 0 ? (
        <MetadataGroup title={_('Forlæg', lang)}>
          {translationSourceNotes}
        </MetadataGroup>
      ) : null}
      {renderedSource != null ? (
        <MetadataGroup title={_('Kilde', lang)}>
          {renderedSource}
        </MetadataGroup>
      ) : null}
      {text.variants.length > 0 ? (
        <MetadataGroup title={_('Andre udgaver', lang)} printHidden>
          <Refs
            refs={text.variants}
            contentLang={text.content_lang}
            currentPoetId={poet.id}
          />
        </MetadataGroup>
      ) : null}
      {text.refs.length > 0 ? (
        <MetadataGroup title={_('Omtalt i', lang)} printHidden>
          <Refs
            refs={text.refs}
            contentLang={text.content_lang}
            currentPoetId={poet.id}
            spacing="5px"
            showPoet={true}
          />
        </MetadataGroup>
      ) : null}
      {(text.translations || []).length > 0 ? (
        <MetadataGroup title={translationsHeading} printHidden>
          <Refs
            refs={text.translations}
            contentLang={text.content_lang}
            currentPoetId={poet.id}
            spacing="5px"
            showPoet={true}
          />
        </MetadataGroup>
      ) : null}
    </>
  ) : null;

  let sidebar = null;
  if (
    text.series != null ||
    hasAboutText ||
    text.pictures.length > 0 ||
    text.keywords.length > 0 ||
    (text.related_date_texts || []).length > 0 ||
    textPictures.length > 0
  ) {
    sidebar = (
      <Stack spacing="20px">
        {text.series != null ? <Continuation series={text.series} lang={lang} /> : null}
        {renderedNotes}
        {renderedTextMetadata}
        <RelatedDateTexts texts={text.related_date_texts || []} lang={lang} />
        {renderedKeywords}
        {renderedPictures}
      </Stack>
    );
  }

  let ogTitle = null;
  if (work.id !== 'andre') {
    ogTitle = _(`{poetName}: »{poemTitle}« fra {workTitle}`, lang, {
      poetName: poetNameString(poet, false, false, lang),
      poemTitle: textLinkTitleString(text),
      workTitle: workTitleString(work, lang),
    });
  } else {
    ogTitle = _(`{poetName}: »{poemTitle}«`, lang, {
      poetName: poetNameString(poet, false, false, lang),
      poemTitle: textLinkTitleString(text),
    });
  }
  let ogDescription = '';
  let shouldIndentTitle = false;
  const hasMarginNotes = blocksHaveMarginNotes(text.blocks);

  let body = null;
  if (text.text_type === 'section' && text.toc != null) {
    body = <TOC toc={text.toc} lang={lang} indent={1} />;
  } else {
    let highlightInterval;
    if (highlight != null) {
      let m = null;
      let from = -1,
        to = -1;
      if ((m = highlight.match(/(\d+)-(\d+)/))) {
        from = parseInt(m[1]);
        to = parseInt(m[2]);
      } else if ((m = highlight.match(/(\d+)ff/))) {
        from = parseInt(m[1]);
        to = Number.MAX_VALUE;
      } else if ((m = highlight.match(/(\d+)/))) {
        from = parseInt(m[1]);
        to = parseInt(m[1]);
      }
      highlightInterval = { from, to };
    }
    const renderedBlocks = text.blocks.map((block, i) => {
      const { type, lines, options } = block;
      const blockOptions = {
        isPoetry: type === 'poetry',
        highlight: highlightInterval,
        ...options,
      };
      const previousBlock = text.blocks[i - 1];
      const previousLines = previousBlock?.lines;
      const endsWithSpacedRule = previousLines?.at(-1)?.[0] === '' &&
        previousLines.at(-2)?.[1]?.hr === true;
      const needsSeparation =
        ['poetry', 'prose'].includes(type) &&
        ['poetry', 'prose'].includes(previousBlock?.type) &&
        endsWithSpacedRule === false;
      return (
        <div key={type + i} id={block.anchor != null ? `embedded-${block.anchor}` : undefined}
          style={needsSeparation === true ? { marginTop: '1.5em' } : undefined}>
          <TextContent
            contentHtml={lines}
            contentLang={block.content_lang ?? text.content_lang}
            lang={lang}
            options={blockOptions}
            type={type}
            keyPrefix={text.id}
          />
        </div>
      );
    });
    body = <div className="text-content">{renderedBlocks}</div>;

    ogDescription = OpenGraph.trimmedDescription(
      // Merge blocks
      text.blocks
        .filter((b) => b.type !== 'epigraph')
        .map((b) => b.lines)
        .reduce((result, lines) => {
          return result.concat(lines);
        }, [])
    );

    // Titlen skal indentes hvis første ikke-epigraph block indeholder numre.
    const firstNonEpigraphBlock = text.blocks.find((b) => b.type !== 'epigraph');
    shouldIndentTitle =
      firstNonEpigraphBlock != null &&
      firstNonEpigraphBlock.lines.find((l) => {
        const lineOptions = l.length > 1 ? l[1] : {};
        return lineOptions.displayNum != null || lineOptions.margin != null;
      }) != null;
  }

  return (
    <Page
      debug={{ ...props, kind: 'text' }}
      headTitle={ogTitle}
      ogTitle={ogTitle}
      ogImage={OpenGraph.poetImage(poet)}
      ogDescription={ogDescription}
      requestPath={`/${lang}/text/${text.id}`}
      canonicalPath={`/${lang}/text/${text.canonical_id || text.id}`}
      noIndex={text.indexable === false}
      crumbs={textCrumbs(lang, workPoet ?? poet, work, section_titles ?? [], text)}
      paging={paging}
      pageTitle={<PoetName poet={poet} includePeriod />}
      pageSubtitle={_('Værker', lang)}
      menuItems={poetMenu(poet)}
      poet={poet}
      selectedMenuItem="works">
      <FootnoteContainer key={text.id}>
        <SidebarSplit
          sidebar={sidebar}
          reserveMarginNotes={hasMarginNotes}>
          <div>
            <article style={{ position: 'relative' }}>
              <Bladrer left target={prev} />
              <Bladrer right target={next} />
              <div
                className="text-content"
                style={{
                  marginLeft: shouldIndentTitle && text.chapter == null ? '1.5em' : 0,
                }}>
                <TextHeading text={text} />
              </div>
              <div>{body}</div>
              <style jsx>{`
                :global(.text-content) {
                  font-family: 'Alegreya', serif;
                  line-height: 1.5;
                  font-size: 1em;
                  display: block;
                  width: 100%;
                }
                :global(.text-content) :global(sc) {
                  font-family: 'Alegreya SC';
                }
                @media print {
                  font-size: 10pt;
                  line-height: 1.5;
                }
              `}</style>
            </article>
          </div>
        </SidebarSplit>
      </FootnoteContainer>
    </Page>
  );
};

TextPage.getInitialProps = async ({ query: { lang, textId, highlight } }) => {
  const json = await Client.text(textId);
  const workPoetId = json.work?.poet_id ?? json.poet?.id;
  const workPoet =
    json.error == null && workPoetId !== json.poet?.id
      ? await Client.poet(workPoetId)
      : json.poet;
  return {
    lang,
    highlight,
    poet: json.poet,
    workPoet,
    work: json.work,
    prev: json.prev,
    next: json.next,
    text: json.text,
    section_titles: json.section_titles,
    error: json.error,
  };
};

export default TextPage;

export const blocksHaveMarginNotes = (blocks) =>
  (blocks || []).some((block) =>
    block.lines.some((line) => {
      const content = line[0];
      return typeof content === 'string' && /<margin(?:\s|>)/.test(content);
    })
  );
