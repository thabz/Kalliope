import { useContext } from 'react';
import CommonData from '../common/commondata.js';
import Dates from '../common/dates.js';
import LangContext from '../common/LangContext.js';
import _ from '../common/translations.js';
import { formattedYear } from '../components/formatteddate.js';

// Compare complete year labels so a single year never hides a wider span.
const breadcrumbIncludesYear = (title, label) => {
  const normalize = value => value.replace(/(\d{2})(\d{2})[-–](\d{2})\b/g, '$1$2–$1$3')
    .replaceAll('-', '–');
  const years = title?.match(/\b\d{4}(?:[-–](?:\d{4}|\d{2}))?\b/g) ?? [];
  return title === label || title?.endsWith(` ${label}`) ||
    years.some(year => normalize(year) === normalize(label));
};

const WorkName = ({ work, cursive = false, useTitle = 'title' }) => {
  const { year } = work;
  var titleTranslated = work[useTitle];
  const lang = useContext(LangContext);

  if (work.id == 'andre') {
    titleTranslated = _('Andre digte', lang);
  } else if (work.virtualType === 'anthology' || work.id === 'antologier') {
    titleTranslated = _('Tekster i andre udgivelser', lang);
  }
  let titlePart = <span>{titleTranslated}</span>;
  let yearPart = null;
  if (year != null) {
    const label = formattedYear(year, lang);
    const yearInCrumb =
      useTitle === 'breadcrumbtitle' &&
      breadcrumbIncludesYear(titleTranslated, label);
    if (!yearInCrumb) {
      yearPart = <span>({label})</span>;
    }
  }

  const parts = [titlePart, yearPart].map((p, i) => {
    let className = i === 0 ? 'title' : 'lighter';
    if (cursive === true && i === 0) {
      className += ' cursive';
    }
    return p ? (
      <span key={i} className={className}>
        {p}{' '}
      </span>
    ) : null;
  });
  return (
    <span className="workname">
      {parts}
      <style jsx>{`
        .workname :global(.title.cursive) {
          font-style: italic;
        }

        :global(.workname) :global(.lighter) {
          color: ${CommonData.lightTextColor} !important;
        }

        :global(a) :global(.workname) :global(.lighter) {
          color: ${CommonData.lightLinkColor} !important;
        }
      `}</style>
    </span>
  );
};

export default WorkName;

export function workTitleString(work, lang = 'da') {
  const { year } = work;
  const title =
    work.virtualType === 'anthology' || work.id === 'antologier'
      ? _('Tekster i andre udgivelser', lang)
      : work.title;
  return Dates.formatTitleAndYear(title, year, lang);
}
