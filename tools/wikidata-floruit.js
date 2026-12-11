// Candidates only: this module never edits metadata or chooses preferred dates.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { floruitBounds, formattedFloruitPoint } from '../common/floruit.js';

export const wikidataFloruitPoint = value => {
  const match = value?.time?.match(/^([+-])(\d{4,16})-\d{2}-\d{2}T00:00:00Z$/);
  if (match == null || [7, 8, 9].includes(value.precision) === false ||
      /^https?:\/\/www\.wikidata\.org\/entity\/Q(1985727|1985786)$/.test(value.calendarmodel ?? '') === false ||
      [value.before ?? 0, value.after ?? 0, value.timezone ?? 0].some(offset => offset !== 0)) {
    throw new Error('Ikke-understøttet Wikidata-tid, kalender eller præcision');
  }
  // Wikibase JSON uses historical numbering; RDF uses astronomical numbering.
  // Only JSON is accepted here. Never apply the RDF year-zero correction.
  const year = Number(match[2]);
  if (Number.isSafeInteger(year) === false || year === 0) throw new Error('Wikibase JSON har intet historisk år 0');
  const precision = { 7: 'century', 8: 'decade', 9: 'year' }[value.precision];
  const point = {
    value: precision === 'century' ? Math.ceil(year / 100) : precision === 'decade' ? Math.floor(year / 10) * 10 : year,
    precision,
    era: match[1] === '-' ? 'bce' : 'ce',
  };
  floruitBounds(point);
  return point;
};

export const wikidataFloruitCandidates = entity => {
  const candidates = [];
  const rejected = [];
  for (const [property, field] of [['P1317', 'when'], ['P2031', 'from'], ['P2032', 'to']]) {
    for (const statement of entity.claims?.[property] ?? []) {
      if (statement.rank === 'deprecated' || statement.mainsnak?.snaktype !== 'value') continue;
      try {
        if (typeof statement.id !== 'string' || statement.id.length === 0) throw new Error('Manglende udsagns-id');
        const point = wikidataFloruitPoint(statement.mainsnak.datavalue?.value);
        const circumstances = (statement.qualifiers?.P1480 ?? []).map(snak => snak.datavalue?.value?.id);
        const certainty = circumstances.includes('Q18122778') === true ? 'probable'
          : circumstances.some(id => ['Q13649246', 'Q18912752'].includes(id)) === true ? 'uncertain' : 'certain';
        candidates.push({
          id: statement.id,
          preferred: false,
          approximate: circumstances.includes('Q5727902'),
          certainty,
          [field]: point,
          // Wikidata has no free-text original wording: retain the encoded value.
          wording: `${property}: ${statement.mainsnak.datavalue.value.time} (precision ${statement.mainsnak.datavalue.value.precision})`,
          sources: [{
            href: `https://www.wikidata.org/wiki/${entity.id}#${property}`,
            label: `Wikidata ${entity.id}, ${property}: ${formattedFloruitPoint(point)}`,
            statement_id: statement.id,
            property,
            data: JSON.stringify(statement),
          }],
        });
      } catch (error) {
        rejected.push({ statement_id: statement.id ?? null, property, reason: error.message, data: statement });
      }
    }
  }
  return { candidates, rejected };
};

if (process.argv[1] != null && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const filename = process.argv[2];
  if (filename == null) throw new Error('Brug: node tools/wikidata-floruit.js entity.json');
  const document = JSON.parse(fs.readFileSync(filename, 'utf8'));
  const entities = document.entities == null ? [document] : Object.values(document.entities);
  process.stdout.write(JSON.stringify(entities.map(entity => ({ id: entity.id, ...wikidataFloruitCandidates(entity) })), null, 2) + '\n');
}
