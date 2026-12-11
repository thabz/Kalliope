import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { renderToStaticMarkup } from 'react-dom/server';
import { DOMParser } from '@xmldom/xmldom';
import { floruitBounds, validateFloruit, formattedFloruit, personChronologyYear } from '../common/floruit.js';
import { formattedAge } from '../common/dates.js';
import { poetNameParts } from '../components/poetname-helpers.js';
import { poetsByBirthDateForCountry } from '../common/sorting.js';
import { groupsByYear, poetListItem } from '../pages/poets.js';
import { PersonMeta } from '../pages/bio.js';
import { parseFloruit } from '../tools/build-static/floruit.js';
import { buildPoetRecords } from '../tools/build-static/corpus-dataset.js';
import { wikidataFloruitPoint, wikidataFloruitCandidates } from '../tools/wikidata-floruit.js';

const year = (value, era = 'ce', precision = 'year') => ({ value, era, precision });
const statement = changes => ({ id: 'one', preferred: false, approximate: false, certainty: 'certain', when: year(5, 'ce', 'century'), wording: 'oprindelig ordlyd', sources: [{ href: 'https://example.org/source', label: 'Kilde, s. 93' }], ...changes });
const period = changes => ({ born: { date: '?' }, dead: { date: '?' }, floruit: [statement()], ...changes });
const poet = changes => ({ id: 'example', country: 'ancgr', type: 'poet', lang: 'grc', name: { lastname: 'Eksempel' }, period: period(), ...changes });
const parse = xml => parseFloruit(new DOMParser().parseFromString(xml, 'text/xml').documentElement);
const time = (date, precision = 9) => ({ time: date, precision, calendarmodel: 'http://www.wikidata.org/entity/Q1985727', timezone: 0, before: 0, after: 0 });

describe('floruit precision and uncertainty', () => {
  it.each([
    [year(5, 'ce', 'century'), [401, 500]],
    [year(5, 'bce', 'century'), [-500, -401]],
    [year(450, 'ce', 'decade'), [450, 459]],
    [year(450, 'bce', 'decade'), [-459, -450]],
    [year(1, 'bce'), [-1, -1]],
    [year(1), [1, 1]],
  ])('keeps historical bounds for %j', (point, bounds) => expect(floruitBounds(point)).toEqual(bounds));

  it.each([year(0), year(-1), year(451, 'ce', 'decade'), year(5, 'ad'), year(5, 'ce', 'day')])('rejects invalid date %j', point => expect(() => floruitBounds(point)).toThrow());

  it('distinguishes an uncertain dating window from actual activity', () => {
    const bounds = statement({ when: undefined, not_before: year(450), not_after: year(480), certainty: 'uncertain', approximate: true });
    const activity = statement({ when: undefined, from: year(450), to: year(480), approximate: true });
    expect(formattedFloruit(bounds)).toBe('muligvis ca. mellem 450 e.Kr. og 480 e.Kr.');
    expect(formattedFloruit(activity)).toBe('virksom ca. 450 e.Kr.–480 e.Kr.');
    expect(validateFloruit([bounds])).toEqual([bounds]);
    expect(validateFloruit([activity])).toEqual([activity]);
    expect(() => validateFloruit([statement({ from: year(450) })])).toThrow('skelne');
    expect(() => validateFloruit([statement({ when: undefined, from: year(480), to: year(450) })])).toThrow('Omvendt');
  });

  it('accepts intervals across the era boundary without inventing year zero', () => {
    const value = statement({ when: undefined, from: year(1, 'bce'), to: year(1) });
    expect(validateFloruit([value])).toEqual([value]);
    expect(personChronologyYear(period({ floruit: [value] }))).toBe(-1);
    expect(formattedFloruit(value)).toBe('virksom 1 f.Kr.–1 e.Kr.');
  });

  it('requires an editorial choice while retaining conflicting assertions', () => {
    const old = statement({ id: 'old', preferred: true });
    const alternative = statement({ id: 'alternative', when: year(6, 'ce', 'century') });
    expect(validateFloruit([old, alternative])).toEqual([old, alternative]);
    expect(() => validateFloruit([{ ...old, preferred: false }, alternative])).toThrow('foretrukket');
    expect(() => validateFloruit([old, { ...alternative, preferred: true }])).toThrow('foretrukket');
    expect(() => validateFloruit([old, old])).toThrow('unikt');
    expect(() => validateFloruit([statement({ wording: '' })])).toThrow('ordlyd');
    expect(() => validateFloruit([statement({ sources: [] })])).toThrow('kilde');
    expect(() => validateFloruit([statement({ sources: [{ href: 'javascript:alert(1)', label: 'Kilde' }] })])).toThrow();
  });

  it.each([
    ['da', 'formentlig 5. årh. e.Kr.'], ['en', 'probably 5th century AD'],
    ['de', 'vermutlich 5. Jh. n. Chr.'], ['fr', 'probablement 5e siècle apr. J.-C.'],
  ])('localizes a probable century in %s', (lang, expected) => expect(formattedFloruit(statement({ certainty: 'probable' }), lang)).toBe(expected));
});

describe('XML, JSON, biography and chronology', () => {
  it('round-trips both Musaios assertions, wording and full Wikidata provenance', () => {
    const xml = fs.readFileSync('fdirs/musaios/info.xml', 'utf8');
    const doc = new DOMParser().parseFromString(xml, 'text/xml');
    const floruit = parseFloruit(doc.getElementsByTagName('period')[0]);
    expect(floruit).toHaveLength(2);
    expect(floruit[0].wording).toContain('ubekjendt');
    expect(floruit[0].certainty).toBe('probable');
    const data = JSON.parse(floruit[1].sources[0].data);
    expect(data.references[0].snaks.P691[0].datavalue.value).toBe('jn19981001875');
    const p = poet({ id: 'musaios', period: period({ floruit }) });
    const [record] = buildPoetRecords({ poets: new Map([['musaios', p]]) });
    expect(JSON.parse(JSON.stringify(record)).floruit).toEqual(floruit);
    expect(record.born.date).toBe('?');
    expect(record.dead.date).toBe('?');
    expect(record.floruit[0].when).toEqual(year(5, 'ce', 'century'));
    const html = renderToStaticMarkup(<PersonMeta poet={p} lang="da" />);
    expect(html).toContain(formattedFloruit(floruit[0]));
    expect(html).toContain('Foretrukket');
    expect(html).toContain('Wikidata Q1954009');
    expect(html).toContain('pg=PA93');
    expect(poetNameParts(p, false, true)[1]).toBe('(formentlig 5. årh. e.Kr.)');
    expect(poetNameParts(poetListItem(p), false, true)[1]).toBe('(formentlig 5. årh. e.Kr.)');
  });

  it('validates the structural XML contract and rejects mixed date families', () => {
    const xml = fs.readFileSync('fdirs/musaios/info.xml', 'utf8');
    const validate = input => execFileSync('xmllint', ['--noout', '--relaxng', 'schemas/info-xml.rng', '-'], { input, stdio: ['pipe', 'pipe', 'pipe'] });
    expect(() => validate(xml)).not.toThrow();
    expect(() => validate(xml.replace('<when precision="century" era="ce">5</when>', '<when precision="century" era="ce">5</when><from precision="year" era="ce">450</from>'))).toThrow();
    expect(() => parse('<period><floruit id="bad"><when precision="year" era="ce">450x</when><wording>kilde</wording><source href="https://example.org"><label>Kilde</label></source></floruit></period>')).toThrow();
  });

  it('uses floruit only as a chronology fallback and never computes an age from it', () => {
    const p = period();
    expect(personChronologyYear(p)).toBe(401);
    expect(formattedAge(p)).toBeNull();
    expect(personChronologyYear({ ...p, baptized: { date: '0450' } })).toBe(450);
    expect(personChronologyYear({ ...p, born: { date: '0460' } })).toBe(460);
    expect(poetNameParts(poet({ period: { ...p, dead: { date: '0480' } } }), false, true)[1]).toBe('(†\u00a0480)');
    const old = poet({ id: 'bce', period: period({ floruit: [statement({ when: year(5, 'bce', 'century') })] }) });
    const known = poet({ id: 'known', period: { born: { date: '0300' } } });
    const unknown = poet({ id: 'unknown', period: period({ floruit: [] }) });
    expect([poet(), known, unknown, old].sort(poetsByBirthDateForCountry('ancgr')).map(p => p.id)).toEqual(['bce', 'known', 'example', 'unknown']);
    expect(groupsByYear([poet()], 'da', 'ancgr')[0].title).toBe('400 - 424');
    expect(buildPoetRecords({ poets: new Map([['old', { ...known, name: { lastname: 'Kendt' } }]]) })[0]).not.toHaveProperty('floruit');
  });
});

describe('Wikidata JSON candidate mapping', () => {
  it.each([
    ['+0500-00-00T00:00:00Z', 7, year(5, 'ce', 'century')],
    ['+0400-00-00T00:00:00Z', 7, year(4, 'ce', 'century')],
    ['+0458-00-00T00:00:00Z', 8, year(450, 'ce', 'decade')],
    ['-0458-00-00T00:00:00Z', 8, year(450, 'bce', 'decade')],
    ['-0500-00-00T00:00:00Z', 7, year(5, 'bce', 'century')],
    ['-0001-00-00T00:00:00Z', 9, year(1, 'bce')],
    ['+0001-00-00T00:00:00Z', 9, year(1)],
  ])('preserves precision and historical numbering %s/%s', (date, precision, expected) => expect(wikidataFloruitPoint(time(date, precision))).toEqual(expected));

  it('preserves the real Musaios statement without selecting it for import', () => {
    const entity = JSON.parse(fs.readFileSync('__tests__/fixtures/musaios-floruit-wikidata.json', 'utf8'));
    const { candidates, rejected } = wikidataFloruitCandidates(entity);
    expect(rejected).toEqual([]);
    expect(candidates[0].when).toEqual(year(5, 'ce', 'century'));
    expect(candidates[0].preferred).toBe(false);
    expect(JSON.parse(candidates[0].sources[0].data)).toEqual(entity.claims.P1317[0]);
  });

  it('keeps independent start/end claims and uncertainty qualifiers with references', () => {
    const snak = (property, date) => ({ id: `${property}-id`, rank: 'preferred', mainsnak: { snaktype: 'value', datavalue: { value: time(date) } }, qualifiers: { P1480: [{ datavalue: { value: { id: 'Q5727902' } } }, { datavalue: { value: { id: 'Q18122778' } } }] }, references: [{ hash: 'source' }] });
    const entity = { id: 'Q1', claims: { P2031: [snak('P2031', '+0450-00-00T00:00:00Z')], P2032: [snak('P2032', '+0480-00-00T00:00:00Z')] } };
    const { candidates } = wikidataFloruitCandidates(entity);
    expect(candidates).toHaveLength(2);
    expect(candidates[0]).toMatchObject({ from: year(450), certainty: 'probable', approximate: true, preferred: false });
    expect(candidates[1]).toHaveProperty('to', year(480));
    expect(JSON.parse(candidates[0].sources[0].data)).toEqual(entity.claims.P2031[0]);
  });

  it.each([
    time('+0000-00-00T00:00:00Z'), time('+0450-00-00T00:00:00Z', 6),
    { ...time('+0450-00-00T00:00:00Z'), calendarmodel: 'unknown' },
    { ...time('+0450-00-00T00:00:00Z'), before: 1 },
  ])('reports unsupported data for editorial review', value => {
    const entity = { id: 'Q1', claims: { P1317: [{ id: 'bad', mainsnak: { snaktype: 'value', datavalue: { value } } }] } };
    const result = wikidataFloruitCandidates(entity);
    expect(result.candidates).toEqual([]);
    expect(result.rejected[0].statement_id).toBe('bad');
    expect(result.rejected[0].data).toEqual(entity.claims.P1317[0]);
  });
});
