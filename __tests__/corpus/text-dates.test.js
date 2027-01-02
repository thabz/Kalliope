import { loadTrackedWorkFiles } from '../../tools/libs/work-files.js';
import {
  findImpreciseTextDates,
  findMissingTextDates,
} from '../../tools/text-date-validation.js';

it('registers complete dates printed in headings and closing datelines', () => {
  const findings = loadTrackedWorkFiles().flatMap(({ filename, content }) =>
    findMissingTextDates({ file: filename, data: content }));
  if (findings.length > 0) {
    throw new Error(findings.map(finding =>
      `${finding.file}:${finding.line} ${finding.textId}: ${finding.printedDate} requires ${finding.date} in <dates> (${finding.location}).`,
    ).join('\n'));
  }
});

it('requires a full date for every written date in a text head', () => {
  const findings = loadTrackedWorkFiles().flatMap(({ filename, content }) =>
    findImpreciseTextDates({ file: filename, data: content }));
  if (findings.length > 0) {
    throw new Error(findings.map(finding =>
      `${finding.file} ${finding.textId}: <written>${finding.date}</written> is not a full date. Use YYYY-MM-DD or remove the date (${finding.location}).`,
    ).join('\n'));
  }
});
