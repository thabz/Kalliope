import Link from 'next/link';
import _ from '../common/translations.js';
import CommonData from '../common/commondata.js';
import * as Links from './links.js';
import TextContent from './textcontent.js';

const TOC = ({ toc, lang, indent }) => {
  const renderItems = (items, indent = 0, level = 1) => {
    const rows = items.map((item, i) => {
      const { id, title, type, prefix, level } = item;
      if (type === 'missing-text') {
        const pages = item.pages?.trim().replace(/\s*[-–—]\s*/g, '–');
        const multiplePages = pages != null && /[–,;]/.test(pages);
        const pageLabel = lang === 'en' && multiplePages === true ? 'pp. {pages}' : 's. {pages}';
        const explanation = item.reason === 'copyright'
          ? _('Udeladt af ophavsretlige grunde.', lang)
          : _('Afventer digitalisering af {reference}.', lang, { reference: _(pageLabel, lang, { pages }) });
        return (
          <tr key={i}>
            <td className="num unlinked" />
            <td>
              {title}
              {item.authorName != null && <span className="author"> — {item.authorName}</span>}
              <br /><small><em>{explanation}</em></small>
            </td>
          </tr>
        );
      }
      if (type === 'section') {
        const renderedTitle = <TextContent contentHtml={title} lang={lang} />;
        let shownTitle = null;
        if (id == null) {
          shownTitle = renderedTitle;
        } else {
          const url = Links.textURL(lang, id);
          shownTitle = <Link href={url}>{renderedTitle}</Link>;
        }
        const className = `section-heading level-${item.level ?? 1}`;
        return (
          <tr key={i}>
            <td className={id == null ? 'num unlinked' : 'num'}>
              {prefix != null && <div className={className}>{prefix}</div>}
            </td>
            <td>
              <h3 className={className}>{shownTitle}</h3>
              {renderItems(
                item.content,
                indent + 1,
                item.level == null ? 1 : item.level
              )}
            </td>
          </tr>
        );
      } else if (type === 'text' && id != null) {
        const url = Links.textURL(lang, id);
        const linkedTitle = (
          <Link href={url}>
            <TextContent contentHtml={title} lang={lang} />
          </Link>
        );
        return (
          <tr key={id}>
            <td className="num">{prefix}</td>
            <td>
              {linkedTitle}
              {item.authorName != null && item.authorName.length > 0 && (
                <span className="author">
                  <span className="author-separator">{' — '}</span>{item.authorName}
                </span>
              )}
              {item.content?.length > 0 && renderItems(item.content, indent + 1, 1)}
            </td>
          </tr>
        );
      }
    });
    const className = `toc level-${level} ${indent === 0 ? 'outer' : ''}`;
    return (
      <table className={className}>
        <tbody>{rows}</tbody>
      </table>
    );
  };

  if (toc == null || toc.length === 0) {
    return null;
  } else {
    return (
      <div>
        {renderItems(toc, indent || 0, 1)}
        <style jsx>{`
          :global(table.toc) {
            margin-left: 30px;
            margin-bottom: 10px;
            cell-spacing: 0;
            cell-padding: 0;
            border-collapse: collapse;
          }
          :global(table.toc.level-3) {
            margin-bottom: 0;
          }
          :global(table.toc.outer) {
            margin-left: 0;
          }
          :global(.toc) :global(.section-heading.level-1) {
            font-weight: 300;
            font-size: 22px;
            padding: 0;
            margin: 0;
            margin-top: 10px;
          }
          :global(.toc) :global(.section-heading.level-2) {
            font-weight: 300;
            font-size: 20px;
            padding: 0;
            margin: 0;
          }
          :global(.toc) :global(.section-heading.level-3) {
            font-weight: normal;
            font-size: 18px;
            padding: 0;
            margin: 0;
          }
          :global(.toc) :global(td.num) {
            text-align: right;
            color: ${CommonData.lightLinkColor};
            white-space: nowrap;
            padding-right: 5px;
            vertical-align: top;
          }
          :global(.toc) :global(td.num.unlinked) {
            color: inherit;
          }
          :global(.toc) :global(td) {
            line-height: 1.7;
            padding: 0;
          }
          :global(.toc) :global(a) {
            text-decoration: none;
          }
          :global(.toc) :global(a:hover) {
            text-decoration: underline;
          }
          :global(.toc) :global(.block),
          :global(.toc) :global(.prose-paragraph),
          :global(.toc) :global(.inner-prose-line) {
            display: inline;
          }
          :global(.toc) :global(.author) {
            color: ${CommonData.lightTextColor};
          }
          :global(.toc) :global(.author-separator) {
            margin: 0 0.3em;
          }
          :global(.nodata) {
            padding: 30px 0;
          }
        `}</style>
      </div>
    );
  }
};

export default TOC;
