import fs from 'fs';
import { execFileSync } from 'child_process';
import { DOMParser } from '@xmldom/xmldom';
import { diffYearsNoYearZero, parseDate } from '../../common/dates.js';
import { flagMap, poetFlag } from '../../common/flags.js';
import { poetNameString } from '../../components/poetname-helpers.js';
import { getChildByTagName } from '../../tools/build-static/xml.js';

const infoXmlFiles = () =>
  execFileSync('git', ['ls-files', 'fdirs/*/info.xml'], { encoding: 'utf8' })
    .split('\n')
    .filter(filename => filename.length > 0);

const ageError = (born, baptized, dead) => {
  const birthYear = parseDate(born)?.year;
  const startYear = birthYear ?? parseDate(baptized)?.year;
  const deathYear = parseDate(dead)?.year;
  if (startYear == null || deathYear == null) {
    return null;
  }

  const age = diffYearsNoYearZero(startYear, deathYear);
  if (age < 0 || age > 120) {
    const start = birthYear == null ? `døbt ${baptized}` : `født ${born}`;
    return `${start}, død ${dead} (ca. ${age} år)`;
  }
  return null;
};

describe('info.xml RELAX NG schema', () => {
  it('accepts multiple nonblank KB search names only in identifiers', () => {
    const validate = (identifiers, names = '') => execFileSync('xmllint', ['--noout', '--relaxng', 'schemas/info-xml.rng', '-'], {
      input: `<person id="test" country="dk" lang="da" type="poet"><name><lastname>Test</lastname>${names}</name><identifiers>${identifiers}</identifiers></person>`,
      stdio: 'pipe',
    });
    expect(() => validate('<kb-creator>Test Hans</kb-creator><kb-creator>Test H</kb-creator>')).not.toThrow();
    expect(() => validate('', '<kb-creator>Test Hans</kb-creator>')).toThrow();
    expect(() => validate('<kb-creator>  </kb-creator>')).toThrow();
  });

  it('rejects works elements in incoming PRs', () => {
    const xml = '<person id="test" country="dk" lang="da" type="poet"><name><lastname>Test</lastname></name><works>1900</works></person>';
    expect(() => execFileSync('xmllint', ['--noout', '--relaxng', 'schemas/info-xml.rng', '-'], {
      input: xml, stdio: 'pipe',
    })).toThrow();
  });
  it('accepts a documented unclassified period without inventing membership', () => {
    const validate = period => execFileSync('xmllint', ['--noout', '--relaxng', 'schemas/info-xml.rng', '-'], {
      input: `<person id="test" country="dk" lang="da" type="poet"><name><lastname>Test</lastname></name>${period}</person>`,
      stdio: 'pipe',
    });
    expect(() => validate('<literary-periods status="unclassified" checked-on="2026-12-04" reason="Ingen sikker placering i de undersøgte kilder."/>')).not.toThrow();
    expect(() => validate('<literary-periods status="unclassified"/>')).toThrow();
    expect(() => validate('<literary-periods status="unclassified" checked-on="2026-12-04" reason=""/>')).toThrow();
    expect(() => validate('<literary-periods status="unclassified" checked-on="2026-12-04" reason="Uafklaret">dk-det-moderne-gennembrud</literary-periods>')).toThrow();
  });
  const people = () => infoXmlFiles().map(filename => {
    const person = new DOMParser().parseFromString(
      fs.readFileSync(filename, 'utf8'), 'text/xml'
    ).documentElement;
    return {
      filename,
      id: person.getAttribute('id'),
      type: person.getAttribute('type'),
      identifiers: getChildByTagName(person, 'identifiers'),
      country: person.getAttribute('country'),
      nationality: person.hasAttribute('nationality')
        ? person.getAttribute('nationality') : null,
    };
  });

  it('keeps Wikidata, VIAF and GND identifiers unique across poets', () => {
    const owners = new Map();
    for (const { id, type, identifiers } of people()) {
      if (type !== 'poet' || identifiers == null) continue;
      for (const tag of ['wikidata', 'viaf', 'gnd']) {
        const value = getChildByTagName(identifiers, tag)?.textContent.trim() ?? '';
        if (value.length === 0) continue;
        const key = `${tag}:${value}`;
        if (owners.has(key) === false) owners.set(key, []);
        owners.get(key).push(id);
      }
    }

    const duplicates = [...owners].filter(([, ids]) => ids.length > 1);
    expect(duplicates).toEqual([]);
  });

  it('requires a non-empty nationality for every country="un" entry', () => {
    const missing = people()
      .filter(person => person.country === 'un' &&
        (person.nationality == null || person.nationality.trim().length === 0))
      .map(person => person.filename);

    expect(missing).toEqual([]);
  });

  it('provides a flag emoji for nationality ?? country for every info.xml entry', () => {
    const failures = [];
    people().forEach(person => {
      const countryCode = person.nationality ?? person.country;
      try {
        if (/^[\u{1F1E6}-\u{1F1FF}]{2}$/u.test(poetFlag(person)) === false) {
          failures.push(`${person.filename}: ${countryCode} er ikke en flag-emoji`);
        }
      } catch (error) {
        failures.push(`${person.filename}: ${error.message}`);
      }
    });

    expect(failures).toEqual([]);
  });

  it('contains only regional indicator flag emoji in the shared flag map', () => {
    Object.values(flagMap).forEach(flag => {
      expect(flag).toMatch(/^[\u{1F1E6}-\u{1F1FF}]{2}$/u);
    });
  });

  it('does not repeat the displayed name in fullname', () => {
    const normalizeName = value => value.normalize('NFC').trim().replace(/\s+/gu, ' ');
    const redundantFullnames = [];

    infoXmlFiles().forEach(filename => {
      const person = new DOMParser().parseFromString(
        fs.readFileSync(filename, 'utf8'), 'text/xml'
      ).documentElement;
      const name = person.getElementsByTagName('name')[0];
      const nameText = tag => name.getElementsByTagName(tag)[0]?.textContent;
      const fullname = nameText('fullname');
      if (fullname == null) {
        return;
      }
      const displayedName = poetNameString({
        name: { firstname: nameText('firstname'), lastname: nameText('lastname') },
      });

      if (normalizeName(fullname) === normalizeName(displayedName)) {
        redundantFullnames.push(`${filename}: ${fullname}`);
      }
    });

    expect(redundantFullnames).toEqual([]);
  });

  it('does not contain retired works elements', () => {
    const retiredWorksElements = infoXmlFiles().filter(filename => {
      const xml = fs.readFileSync(filename, 'utf8');

      return /<works(?:\s|>)/.test(xml);
    });

    expect(retiredWorksElements).toEqual([]);
  });

  it('requires literary periods for every poet', () => {
    const missingLiteraryPeriods = infoXmlFiles().filter(filename => {
      const xml = fs.readFileSync(filename, 'utf8');
      const isPoet = /<person\b[^>]*\btype=["']poet["']/.test(xml);
      const literaryPeriods = xml.match(/<literary-periods>([\s\S]*?)<\/literary-periods>/)?.[1]?.trim();

      const explicitlyUnclassified = /<literary-periods\b[^>]*\bstatus=["']unclassified["']/.test(xml);
      return isPoet === true && explicitlyUnclassified === false &&
        (literaryPeriods == null || literaryPeriods.length === 0);
    });

    expect(missingLiteraryPeriods).toEqual([]);
  });

  it.each([
    ['1803-08-25', null, '1961-09-10', 158],
    ['1803-08-25', null, '1861-09-10', null],
    ['1800', null, '1920', null],
    ['ca. 1800', null, '1921', 121],
    ['1800', null, '1799', -1],
    ['?', '1800', '1921', 121],
    ['?', null, '1921', null],
    ['1800', null, '?', null],
    ['-0040', null, '0081', null],
    ['-0040', null, '0082', 121],
  ])('checks lifespan for birth %s, baptism %s and death %s', (born, baptized, dead, invalidAge) => {
    const error = ageError(born, baptized, dead);
    if (invalidAge == null) {
      expect(error).toBeNull();
    } else {
      expect(error).toContain(`ca. ${invalidAge} år`);
    }
  });

  it('requires birth or baptism and death dates and checks lifespans for non-collections', () => {
    const errors = [];

    infoXmlFiles().forEach(filename => {
      const person = new DOMParser().parseFromString(
        fs.readFileSync(filename, 'utf8'), 'text/xml'
      ).documentElement;
      const type = person.getAttribute('type');
      if (type === 'collection') {
        return;
      }
      const period = person.getElementsByTagName('period')[0];
      const born = period?.getElementsByTagName('born')[0];
      const baptized = period?.getElementsByTagName('baptized')[0];
      const dead = period?.getElementsByTagName('dead')[0];
      const eventDate = element => element?.getElementsByTagName('date')[0]?.textContent.trim();

      [['born/baptized', born ?? baptized], ['dead', dead]].forEach(([event, element]) => {
        const date = eventDate(element);
        if (date == null || date.length === 0) {
          errors.push(`${filename}: ${event}/date mangler; brug ? ved ukendt dato`);
        }
      });

      const error = ageError(eventDate(born), eventDate(baptized), eventDate(dead));
      if (error != null) {
        errors.push(`${filename}: ${error}`);
      }
    });

    expect(errors).toEqual([]);
  });

  it('validates all tracked info.xml files', () => {
    const files = infoXmlFiles();

    expect(files.length).toBeGreaterThan(0);

    try {
      execFileSync(
        'xmllint',
        ['--noout', '--relaxng', 'schemas/info-xml.rng', ...files],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }
      );
    } catch (error) {
      throw new Error(error.stderr || error.message);
    }
  });
});
