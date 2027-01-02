import Link from 'next/link';
import Router from 'next/router';
import { useEffect } from 'react';
import CommonData from '../common/commondata.js';
import * as Strings from '../common/strings.js';
import _ from '../common/translations.js';
import { textLinkTitleString } from '../components/textname.js';
import * as Links from './links.js';
import PoetName from './poetname.js';
import TextContent from './textcontent.js';
import Tooltip from './tooltip.js';
import WorkName from './workname.js';

export const Paging = (props) => {
  const { prev, next } = props;

  const onKeyDown = (e) => {
    if (
      e.defaultPrevented === true ||
      e.repeat === true ||
      e.metaKey === true ||
      e.ctrlKey === true ||
      e.altKey === true ||
      e.shiftKey === true
    ) {
      return;
    }
    if (e.keyCode === 37) {
      // Left cursor key
      if (prev != null && window && !window.searchFieldHasFocus) {
        Router.push(prev.url);
        window.scrollTo(0, 0);
        e.preventDefault();
      }
    } else if (e.keyCode === 39) {
      // Right cursor key
      if (next != null && window && !window.searchFieldHasFocus) {
        Router.push(next.url);
        window.scrollTo(0, 0);
        e.preventDefault();
      }
    }
  };
  useEffect(() => {
    if (
      document != null &&
      document.body != null &&
      document.body.classList != null
    ) {
      document.addEventListener('keydown', onKeyDown);
      return () => {
        document.removeEventListener('keydown', onKeyDown);
      };
    }
  });

  const arrows = [prev, next].map((item, i) => {
    if (item == null) return null;
    const { url, title } = item;
    const arrow = i === 0 ? '←' : '→';
    const style = { marginLeft: '16px', fontSize: '18px' };
    return (
      <div style={style} key={i}>
        <Tooltip text={title} placement="below">
          <Link href={url} aria-label={title} style={{ textDecoration: 'none' }}>
            {arrow}
          </Link>
        </Tooltip>
      </div>
    );
  });
  return <div style={{ display: 'flex', padding: '4px 0' }}>{arrows}</div>;
};

export const kalliopeCrumbs = (lang) => {
  return [
    {
      url: Links.frontPageURL(lang),
      title: 'Kalliope',
    },
  ];
};

export const poetsCrumbs = (lang, poet) => {
  let poetsLinkText;
  if (poet.type === 'person') {
    poetsLinkText = _('Personer', lang);
  } else if (poet.type === 'artist') {
    poetsLinkText = _('Kunstnere', lang);
  } else {
    if (poet.country !== 'dk') {
      const cn = CommonData.countries.filter((c) => {
        return c.code === poet.country;
      })[0];
      poetsLinkText =
        Strings.toTitleCase(cn.adjective[lang]) + ' ' + _('digtere', lang);
    } else {
      poetsLinkText = _('Digtere', lang);
    }
  }
  Links.poetURL(lang, poet.id);
  return [
    ...kalliopeCrumbs(lang),
    {
      title: poetsLinkText,
      url: Links.poetsURL(lang, 'name', poet.country),
    },
  ];
};

export const poetCrumbs = (lang, poet) => {
  return [
    ...poetsCrumbs(lang, poet),
    {
      url: Links.poetURL(lang, poet.id),
      title: <PoetName poet={poet} />,
    },
  ];
};

export const poetCrumbsWithTitle = (lang, poet, title) => {
  return [
    ...poetsCrumbs(lang, poet),
    {
      url: Links.poetURL(lang, poet.id),
      title: <PoetName poet={poet} />,
    },
    { url: null, title },
  ];
};
export const worksCrumbs = (lang, poet) => {
  return [
    ...poetsCrumbs(lang, poet),
    {
      title: <PoetName poet={poet} />,
    },
    {
      url: Links.worksURL(lang, poet.id),
      title: _('Værker', lang),
    },
  ];
};
export const workCrumbs = (lang, poet, work) => {
  const workLink = {
    title: <WorkName lang={lang} work={work} useTitle="breadcrumbtitle" />,
    url: Links.workURL(lang, work.poet_id ?? poet.id, work.id),
  };
  let parentLink;
  if (work.parent != null) {
    // Keep an identical period on the volume, where it also works on its own.
    const parent = work.type === 'periodical' && work.parent.year === work.year
      ? { ...work.parent, year: null }
      : work.parent;
    parentLink = {
      title: (
        <WorkName lang={lang} work={parent} useTitle="breadcrumbtitle" />
      ),
      url: Links.workURL(lang, work.parent.poet_id ?? work.poet_id ?? poet.id, work.parent.id),
    };
  }

  return [...poetCrumbs(lang, poet), parentLink, workLink].filter((n) => {
    return n != null;
  });
};

export const textCrumbs = (lang, poet, work, sectionTitles, text) => {
  let parentSectionsBreadcrumbs = [];
  if (sectionTitles != null) {
    parentSectionsBreadcrumbs = sectionTitles.map((t) => {
      let title = (
        <TextContent
          contentHtml={[[t.title, { html: true }]]}
          lang={lang}
          contentLang={lang}
        />
      );
      let url = null;
      if (t.id != null) {
        url = Links.textURL(lang, t.id);
      }
      return { url, title };
    });
  }
  const textCrumb = {
    title: textLinkTitleString(text),
    url: null,
  };
  return [
    ...workCrumbs(lang, poet, work),
    ...parentSectionsBreadcrumbs,
    textCrumb,
  ];
};

const Breadcrumbs = (props) => {
  const { lang, crumbs, rightSide } = props;

  let joinedLinks = [];
  const visibleCrumbs = crumbs.filter((x) => x != null);
  visibleCrumbs.forEach((crumb, i) => {
    if (i !== 0) {
      joinedLinks.push(<div key={'arrow' + i}>&nbsp;→&nbsp;</div>);
    }
    let link = null;
    if (i !== visibleCrumbs.length - 1 && crumb.url != null) {
      link = <Link href={crumb.url}>{crumb.title}</Link>;
    } else {
      link = crumb.title;
    }
    joinedLinks.push(<div key={'link' + i}>{link}</div>);
  });

  return (
    <div className="nav-container">
      <nav>{joinedLinks}</nav>
      <div className="right-side">{rightSide}</div>
      <style jsx>{`
        nav {
          display: flex;
          flex-wrap: wrap;
          line-height: 19px;
        }
        nav :global(a) {
          text-decoration: none;
        }
        nav:empty::before {
          content: 'Kalliope';
          visibility: hidden;
          padding: 4px 0;
        }
        nav > :global(div) {
          flex-shrink: 1;
          padding: 4px 0px;
        }
        .nav-container {
          margin-top: 10px;
          margin-bottom: 80px;
          width: 100%;
          display: flex;
          justify-content: space-between;
          font-size: 16px;
          font-weight: 400;
        }
        @media (max-width: 480px) {
          .right-side {
            display: none;
          }
        }
        @media print {
          .nav-container {
            display: none;
          }
        }
      `}</style>
    </div>
  );
};

export default Breadcrumbs;
