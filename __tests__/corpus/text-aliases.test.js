import { DOMParser } from '@xmldom/xmldom';
import { copenhagenDateStamp, isValidDateStamp } from '../../tools/libs/text-id.js';
import { loadTrackedWorkFiles } from '../../tools/libs/work-files.js';

const calendarDay = stamp => {
  if (stamp == null || isValidDateStamp(stamp) !== true) return null;
  return Date.UTC(Number(stamp.slice(0, 4)), Number(stamp.slice(4, 6)) - 1, Number(stamp.slice(6))) / 86400000;
};

const idDay = id => calendarDay(id.match(/(\d{8})\d{2,}[a-z]*$/i)?.[1]);

const tooClose = (id, alias, today) => {
  const day = idDay(id);
  const aliasDay = idDay(alias);
  return day != null && aliasDay != null && today - aliasDay <= 30 && Math.abs(day - aliasDay) < 30;
};

it('compares calendar days independently of author, sequence and date order', () => {
  const today = calendarDay('20240302');
  expect(tooClose('a2024020101', 'a2024020101b', today)).toBe(true);
  expect(tooClose('a20240301101', 'b2024020101', today)).toBe(true);
  expect(tooClose('a2024020101', 'b2024030201', today)).toBe(false);
  expect(tooClose('a2024020101', 'old-id', today)).toBe(false);
});

it('exempts aliases older than 30 days even when the canonical id is recent', () => {
  const today = calendarDay('20240302');
  expect(tooClose('a2024021501', 'b2024013101', today)).toBe(false);
  expect(tooClose('a2024021501', 'b2024020101', today)).toBe(true);
});

it('keeps recent text aliases at least 30 days apart from their canonical ids', () => {
  const today = calendarDay(copenhagenDateStamp());
  const issues = [];
  for (const { filename, content } of loadTrackedWorkFiles()) {
    if (content.includes('aliases') !== true) continue;
    const document = new DOMParser().parseFromString(content, 'text/xml');
    for (const text of Array.from(document.getElementsByTagName('text'))) {
      if (text.hasAttribute('aliases') !== true) continue;
      const id = text.getAttribute('id');
      for (const alias of text.getAttribute('aliases').split(',').map(value => value.trim())) {
        if (tooClose(id, alias, today) === true) issues.push(`${filename}: ${id} → ${alias}`);
      }
    }
  }
  expect(issues).toEqual([]);
});
