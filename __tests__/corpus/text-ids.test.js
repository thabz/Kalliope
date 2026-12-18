import { execFileSync } from 'child_process';
import { loadTrackedWorkFiles } from '../../tools/libs/work-files.js';
import { hasPublicationPrefix, parseWorkTextIds } from '../../tools/libs/text-id.js';
import {
  collectTextIdsAtRef,
  newTextIdErrors,
} from '../../tools/validate-new-text-ids.js';

describe('tracked work corpus text and section ids', () => {
  it('never uses an anthology or periodical id for any text or section', () => {
    const issues = loadTrackedWorkFiles().flatMap(({ content, filename }) =>
      parseWorkTextIds(content, filename).texts,
    ).filter(({ id }) =>
      hasPublicationPrefix(id) === true,
    ).map(({ filename, id, poetId }) => `${filename}: ${id} belongs to ${poetId}`);

    expect(issues).toEqual([]);
  });

  it('validates new ids against the shared poet, date, and sequence rule', () => {
    const baseRef = execFileSync('git', ['merge-base', 'origin/master', 'HEAD'], {
      encoding: 'utf8',
    }).trim();
    const baseTexts = collectTextIdsAtRef(baseRef);
    const headTexts = loadTrackedWorkFiles().flatMap(({ content, filename }) =>
      parseWorkTextIds(content, filename).texts,
    );

    expect(newTextIdErrors(baseTexts, headTexts)).toEqual([]);
  });
});
