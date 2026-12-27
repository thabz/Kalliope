import { useContext, useState } from 'react';
import { createURL } from '../common/client.js';
import LangContext from '../common/LangContext.js';
import { latestNewsForDate } from '../common/news.js';
import _ from '../common/translations.js';
import { formattedDate } from '../components/formatteddate.js';
import { kalliopeMenu } from '../components/menu.js';
import Page from '../components/page.js';
import PageLead from '../components/pagelead.js';
import Picture from '../components/picture.js';
import SidebarSplit from '../components/sidebarsplit.js';
import SplitWhenSmall from '../components/split-when-small.js';
import SubHeading from '../components/subheading.js';
import TextContent from '../components/textcontent.js';
import Tooltip from '../components/tooltip.js';

const TodaysEvents = ({ events }) => {
  const lang = useContext(LangContext);

  if (events == null || events.length == 0) {
    return null;
  }
  const nowYear = new Date().getFullYear();
  const renderedEvents = events
    .filter((item) => item.type !== 'image')
    .map((item, i) => {
      const yearsAgo = nowYear - parseInt(item.date.substring(0, 4));
      const date = formattedDate(item.date, lang);
      const tooltip = _('{yearsAgo} år siden i dag', lang, { yearsAgo });
      const yearHtml = (
        <div className="today-date">
          <Tooltip
            text={tooltip}
            ariaLabel={`${date} – ${tooltip}`}
            focusable>
            {date}
          </Tooltip>
        </div>
      );
      const html = (
        <TextContent
          contentHtml={item.content_html}
          contentLang={item.content_lang}
          lang={lang}
        />
      );
      return (
        <div className="today-item" key={i}>
          {yearHtml}
          <div className="today-body">{html}</div>
        </div>
      );
    });
  let pictureItems = events
    .filter((item) => item.type === 'image' && item.src != null)
    .map((item, i) => {
      const picture = {
        ...item,
        lang: item.content_lang,
      };
      const html = (
        <div className="picture-item">
          <Picture
            pictures={[picture]}
            lang={lang}
            contentLang={item.content_lang}
          />
        </div>
      );
      return (
        <div className="today-item" key={i}>
          <div className="today-body">{html}</div>
        </div>
      );
    });
  let pictureItem = pictureItems.length > 0 ? pictureItems[0] : null;
  return (
    <div>
      <SubHeading>{_('Dagen i dag', lang)}</SubHeading>
      <SplitWhenSmall>
        <div>{renderedEvents}</div>
        <div style={{ marginTop: '40px' }}>{pictureItem}</div>
      </SplitWhenSmall>
      <style jsx>{`
        :global(div.today-item) {
          margin-bottom: 20px;
        }
        :global(div.today-date) {
          font-size: 0.9em;
          margin-bottom: 3px;
        }
        :global(div.today-body) {
          line-height: 1.6;
        }
      `}</style>
    </div>
  );
};

const Recommendations = ({ items }) => {
  const lang = useContext(LangContext);
  const [categoryIndex, setCategoryIndex] = useState(0);
  if (items.length === 0) {
    return null;
  }

  const categories = Array.isArray(items[0].items) ? items : [{ items }];
  const category = categories[categoryIndex % categories.length];
  const stepCategory = direction => {
    setCategoryIndex(index => (index + direction + categories.length) % categories.length);
  };

  return (
    <section>
      <SubHeading>{_('Særligt anbefalet', lang)}</SubHeading>
      {categories.length > 1 ? (
        <div className="category-picker">
          <button type="button" aria-label={_('Forrige kategori', lang)} onClick={() => stepCategory(-1)}>←</button>
          <h3 aria-live="polite" lang="da">{category.title}</h3>
          <button type="button" aria-label={_('Næste kategori', lang)} onClick={() => stepCategory(1)}>→</button>
        </div>
      ) : null}
      <ul>
        {category.items.map(item => (
          <li key={item.id}>
            <div>
              <a href={`/${lang}${item.href}`} lang={item.lang}>{item.title}</a>
              <div className="poet">{item.poet}</div>
            </div>
            {item.image != null ? <img src={item.image} alt="" /> : null}
          </li>
        ))}
      </ul>
      <style jsx>{`
        section {
          margin-bottom: 40px;
        }
        ul {
          list-style: none;
          margin: -22px 0 0;
          padding: 0;
        }
        .category-picker {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin: -22px 0 12px;
        }
        .category-picker + ul {
          margin-top: 0;
        }
        .category-picker h3 {
          margin: 0;
          font-size: 1em;
          font-weight: 600;
          text-align: center;
        }
        .category-picker button {
          min-width: 36px;
          min-height: 36px;
          border: 1px solid rgba(128, 128, 128, 0.35);
          border-radius: 3px;
          background: transparent;
          color: inherit;
          font-size: 1em;
          cursor: pointer;
        }
        li {
          border-bottom: 1px solid rgba(128, 128, 128, 0.35);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 8px 0;
          min-height: 48px;
        }
        img {
          width: 48px;
          height: 48px;
          flex-shrink: 0;
          object-fit: cover;
          border-radius: 3px;
        }
        .poet {
          margin-top: 6px;
          font-size: 0.9em;
        }
      `}</style>
    </section>
  );
};

const News = ({ news }) => {
  const lang = useContext(LangContext);

  if (news.length === 0) {
    return null;
  }

  const items = news
    .map((item, i) => {
      const { date, content_html, content_lang } = item;
      return (
        <div className="news-item" key={date + i}>
          <div className="news-body">
            <TextContent
              contentHtml={content_html}
              contentLang={content_lang}
              lang={lang}
            />
          </div>
          <div className="news-date">{formattedDate(date, lang)}</div>
          <style jsx>{`
            div.news-item {
              margin-bottom: 20px;
            }
            div.news-body {
              line-height: 1.6;
            }
            div.news-body :global(p) {
              margin: 0;
            }
            div.news-body :global(.prose-paragraph + .prose-paragraph) {
              margin-top: 0.3em;
            }
            div.news-date {
              margin-top: 5px;
              font-size: 0.9em;
              color: #757575;
              text-align: right;
            }
          `}</style>
        </div>
      );
    });

  return (
    <div>
      <SubHeading>{_('Seneste nyt', lang)}</SubHeading>
      {items}
    </div>
  );
};

const zeroPad = (n) => {
  return n < 10 ? `0${n}` : `${n}`;
};

const fetchOptionalArray = async (path) => {
  try {
    const response = await fetch(createURL(path));
    if (response.ok !== true) {
      return [];
    }
    const data = await response.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
};

let Index = (props) => {
  const { news, recommendations = [], todaysEvents, pagingContext } = props;
  const lang = useContext(LangContext);

  const requestPath = `/${lang}/`;

  const paging =
    pagingContext != null
      ? {
          prev: {
            url: `/${lang}/?date=${pagingContext.prev}`,
            title: _('En dag tilbage', lang),
          },
          next: {
            url: `/${lang}/?date=${pagingContext.next}`,
            title: _('En dag frem', lang),
          },
        }
      : null;

  const hasMainContent = news.length > 0 || recommendations.length > 0;
  const hasTodaysEvents = todaysEvents.length > 0;
  const mainContent = (
    <div>
      <Recommendations items={recommendations} />
      <News news={news} />
    </div>
  );
  const eventsSection = <TodaysEvents events={todaysEvents} />;

  return (
    <Page
      headTitle="Kalliope"
      pageTitle="Kalliope"
      requestPath={requestPath}
      menuItems={kalliopeMenu()}
      selectedMenuItem="index"
      paging={paging}>
      <div className="front-page">
        <PageLead>
          {_(
            'Kalliope er et digitalt bibliotek for poesi og klassisk litteratur. Her finder du digte, oversættelser, forfatterbiografier og litterære noter, frit tilgængeligt og forbundet gennem personer, værker, steder og historiske perioder.',
            lang
          )}
        </PageLead>
        {hasMainContent && hasTodaysEvents ? (
          <SidebarSplit sidebar={eventsSection}>
            {mainContent}
          </SidebarSplit>
        ) : (
          <div>
            {mainContent}
            {hasTodaysEvents ? eventsSection : null}
          </div>
        )}
      </div>
    </Page>
  );
};

Index.getInitialProps = async ({ query: { lang, date } }) => {
  if (lang == null) {
    lang = 'da';
  }
  const country = lang === 'da' ? 'dk' : 'gb';
  let dayAndMonth = date;
  let pagingContext = null;
  if (dayAndMonth == null) {
    const date = new Date();
    const day = zeroPad(date.getDate());
    const month = zeroPad(date.getMonth() + 1);
    dayAndMonth = `${month}-${day}`;
  } else {
    // For debugging we accept an URL-param date with the format 'MM-DD'.
    // When that exists we enable the paging arrow on the top of the page.
    const parts = dayAndMonth.split('-');
    const month = parseInt(parts[0]) - 1;
    const day = parseInt(parts[1]);
    const date = new Date();
    date.setFullYear(new Date().getFullYear(), month, day);
    const prev = new Date(date.getTime() - 24 * 60 * 60 * 1000);
    const next = new Date(date.getTime() + 24 * 60 * 60 * 1000);
    pagingContext = {
      prev: `${zeroPad(prev.getMonth() + 1)}-${zeroPad(prev.getDate())}`,
      next: `${zeroPad(next.getMonth() + 1)}-${zeroPad(next.getDate())}`,
    };
  }
  const [todaysEvents, allNews, recommendations] = await Promise.all([
    fetchOptionalArray(`/api/today/${lang}/${dayAndMonth}.json`),
    fetchOptionalArray(`/api/news_${lang}.json`),
    fetchOptionalArray('/api/recommendations.json'),
  ]);
  const news = latestNewsForDate(allNews, date);

  return { lang, country, news, recommendations, todaysEvents, pagingContext };
};

export default Index;
