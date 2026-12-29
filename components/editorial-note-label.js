import { useContext } from 'react';
import LangContext from '../common/LangContext.js';
import _ from '../common/translations.js';
import InlineLabel from './inline-label.js';
import Tooltip from './tooltip.js';

const EditorialNoteLabel = ({ author }) => {
  const lang = useContext(LangContext);
  const explanation = author == null
    ? _('Kalliopes redaktionelle note', lang)
    : _('Note af {name}', lang, { name: author.name });
  return (
    <InlineLabel editorial>
      <Tooltip text={explanation} ariaLabel={explanation} focusable>
        {author?.label ?? 'Kalliope'}
      </Tooltip>
    </InlineLabel>
  );
};

export default EditorialNoteLabel;
