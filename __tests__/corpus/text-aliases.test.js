import { DOMParser } from '@xmldom/xmldom';
import { isValidDateStamp } from '../../tools/libs/text-id.js';
import { loadTrackedWorkFiles } from '../../tools/libs/work-files.js';

const idDay = id => {
  const stamp = id.match(/(\d{8})\d{2,}[a-z]*$/i)?.[1];
  if (stamp == null || isValidDateStamp(stamp) !== true) return null;
  return Date.UTC(Number(stamp.slice(0, 4)), Number(stamp.slice(4, 6)) - 1, Number(stamp.slice(6))) / 86400000;
};

const tooClose = (id, alias) => {
  const day = idDay(id);
  const aliasDay = idDay(alias);
  return day != null && aliasDay != null && Math.abs(day - aliasDay) < 30;
};

it('compares calendar days independently of author, sequence and date order', () => {
  expect(tooClose('a2024020101', 'a2024020101b')).toBe(true);
  expect(tooClose('a20240301101', 'b2024020101')).toBe(true);
  expect(tooClose('a2024020101', 'b2024030201')).toBe(false);
  expect(tooClose('a2024020101', 'old-id')).toBe(false);
});

it('keeps text aliases at least 30 days apart from their canonical ids', () => {
  const issues = [];
  for (const { filename, content } of loadTrackedWorkFiles()) {
    if (content.includes('aliases') !== true) continue;
    const document = new DOMParser().parseFromString(content, 'text/xml');
    for (const text of Array.from(document.getElementsByTagName('text'))) {
      if (text.hasAttribute('aliases') !== true) continue;
      const id = text.getAttribute('id');
      for (const alias of text.getAttribute('aliases').split(',').map(value => value.trim())) {
        if (tooClose(id, alias) === true) issues.push(`${filename}: ${id} → ${alias}`);
      }
    }
  }
  expect(issues).toEqual([]);
});
