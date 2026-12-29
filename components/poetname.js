import { useContext } from 'react';
import LangContext from '../common/LangContext.js';
import { poetNameParts } from './poetname-helpers.js';

const PoetName = (props) => {
  const { poet, lastNameFirst, includePeriod } = props;
  const lang = useContext(LangContext);
  let pp = null;
  const p = poetNameParts(poet, lastNameFirst, includePeriod, lang);
  const p0 =
    p[0] != null ? (
      <span key={0} className="name">
        {p[0]}
      </span>
    ) : null;
  // Hold leveårene samlet, medmindre de fylder mere end en hel linje.
  const p1 =
    p[1] != null ? (
      <span key={1} className="lighter">
        {' '}
        <span
          style={{
            display: 'inline-block',
            maxWidth: '100%',
            textWrap: 'balance',
          }}
        >
          {p[1]}
        </span>
      </span>
    ) : null;
  if (p0 && p1) {
    pp = [p0, p1];
  } else if (p0) {
    pp = p0;
  }
  return <span className="poetname">{pp}</span>;
};

export default PoetName;
