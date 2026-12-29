import FacsimileLink from './facsimilelink.js';
import PageTranscription from './pagetranscription.js';

const labels = {
  dedication: 'Dedikationsbladet',
  'half-title': 'Smudstitelbladet',
  'series-title': 'Serietitelbladet',
  'part-title': 'Deltitelbladet',
  colophon: 'Kolofonen',
  imprimatur: 'Imprimatur',
  privilege: 'Privilegiet',
  subscribers: 'Subskribentlisten',
  contents: 'Den oprindelige indholdsfortegnelse',
};

export default function Paratext({ entry, poetId }) {
  const label = (
    <FacsimileLink
      poetId={entry.facsimilePoetId ?? poetId}
      facsimile={entry.facsimile}
      pageCount={entry.facsimilePageCount}
      firstPage={entry.facsimilePages[0]}>
      {labels[entry.type]}
    </FacsimileLink>
  );
  return <PageTranscription label={label} title={entry.title} year={entry.year}
    transcription={entry.transcription} lang={entry.lang} />;
}
