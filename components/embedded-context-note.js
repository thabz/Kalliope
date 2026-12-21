import Link from 'next/link';
import _ from '../common/translations.js';
import * as Links from './links.js';
import Note from './note.js';

const ProseContext = ({ text, work, lang }) => {
  const section = text.parent_context?.parts?.at(-1)?.title;
  const source = work.sources?.default?.bibliography;
  const authors = source?.authors?.map(author => author.name).filter(name => name != null && name !== '');
  const year = source?.year ?? work.year;
  const pages = text.source?.pages?.trim().replace(/\s*[-–]\s*/g, '–');
  const pageLabel = lang === 'en' && pages?.includes('–') === true ? 'pp. {pages}' : 's. {pages}';
  const prefix = section != null && section !== work.title
    ? _('Fra afsnittet »{section}« i', lang, { section })
    : _('Fra', lang);
  return <>
    {prefix} {authors?.length > 0 && `${authors.join(', ')}: `}<i>{work.title}</i>
    {source?.volume != null && ', ' + _('bind {volume}', lang, { volume: source.volume })}
    {year != null && ` (${year})`}
    {pages != null && pages !== '' && <>, <span style={{ whiteSpace: 'nowrap' }}>{_(pageLabel, lang, { pages })}</span></>}
    {'. '}
  </>;
};

const DramaticContext = ({ text, work, lang }) => {
  const context = text.parent_context;
  const parts = (context?.parts ?? []).map(part => part.number != null
    ? _(`{number}. ${part.unit}`, lang, { number: part.number })
    : part.title);
  const title = context?.title ?? work.title;
  const location = parts.length > 0 ? `, ${parts.join(', ')}` : '';
  const punctuation = /[.!?]$/.test(parts.at(-1) ?? title) === true ? ' ' : '. ';
  return <>{_('Fra', lang)} <i>{title}</i>{location}{punctuation}</>;
};

const EmbeddedContextNote = ({ text, work, lang }) => {
  const Context = work.type === 'prose' ? ProseContext : DramaticContext;
  return <Note type="embedded-context" editorial={true}>
    <Context text={text} work={work} lang={lang} />
    <Link href={`${Links.textURL(lang, text.parent_text_id)}#embedded-${text.id}`}>
      {_('Læs i sammenhæng', lang)}
    </Link>
  </Note>;
};

export default EmbeddedContextNote;
