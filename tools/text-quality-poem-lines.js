import { textMatches } from './libs/text-ranges.js';
import { discoverPoetFiles } from './libs/poet-files.js';
import fs from 'fs';
import path from 'path';
import { fileExists, loadText } from './libs/helpers.js';
import {
  filterTextDataByMinDate,
  hasPdfFacsimile,
} from './text-quality-filters.js';
import {
  getChildByTagName,
  getChildren,
  getElementsByTagName,
  parseXMLFragment,
  safeGetAttr,
} from './build-static/xml.js';
import {
  effectiveTextTitles,
  extractTitle,
} from './build-static/parsing.js';

const flatten = array => [].concat(...array);

const lineStarts = text => {
  const starts = [0];
  let index = -1;
  while ((index = text.indexOf('\n', index + 1)) !== -1) {
    starts.push(index + 1);
  }
  return starts;
};

const lineNumberAt = (starts, index) => {
  let low = 0;
  let high = starts.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (starts[middle] <= index) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }
  return low;
};

const parseIntOrNull = value => {
  const parsed = parseInt(value, 10);
  return Number.isNaN(parsed) ? null : parsed;
};

const firstYear = text => {
  const match = (text || '').match(/\d{3,4}/);
  return match == null ? null : parseIntOrNull(match[0]);
};

const firstMatch = (text, regexp) => {
  const match = text.match(regexp);
  return match == null ? null : match[1];
};

const normalizeFileName = filename =>
  filename.replace(/^\.\//, '').replace(/^fdirs\//, '').replace(/\\/g, '/');

const stripXmlComments = data => data.replace(/<!--[\s\S]*?-->/g, '');


const indentationWidth = line => {
  const prefix = line.match(/^[ \t]*/u)[0];
  let width = 0;
  [...prefix].forEach(character => {
    width += character === '\t' ? 4 - (width % 4) : 1;
  });
  return width;
};

const removeRegionContentKeepingLines = (data, regexp) =>
  data.replace(regexp, match => match.replace(/[^\n]/gu, ''));

const poetryContentForIndentation = data => {
  const withoutComments = removeRegionContentKeepingLines(
    data,
    /<!--[\s\S]*?-->/gu,
  );
  return removeRegionContentKeepingLines(
    withoutComments,
    /<(footnote|note)\b[^>]*>[\s\S]*?<\/\1>/gu,
  );
};

const poetryLineIndentation = line => {
  if (
    /<nonum(?:\s|>)/u.test(line) ||
    /^\s*<wrap(?:\s|>)/u.test(line) ||
    /^\s*<hr(?:\s|\/?>)/u.test(line) ||
    /^\s*-{3,}\s*$/u.test(line)
  ) {
    return null;
  }

  const content = line.replace(
    /^(?:<pb\b[^>]*\/>|<margin\b[^>]*>[\s\S]*?<\/margin>)+/u,
    '',
  );
  const plainText = content.replace(/<[^>]+>/gu, '').trim();
  return plainText === '' ? null : indentationWidth(content);
};

const findCommonPoetryIndentationFindings = ({
  file,
  data,
  context = createTextContext(data),
}) => {
  const issues = [];
  for (const textMatch of textMatches(data)) {
    const text = textMatch[0];
    const textWithoutNotes = text.replace(/<(note|footnote)\b[^>]*>[\s\S]*?<\/\1>/gu,
      note => note.replace(/[^\n]/g, ' '));
    const textId = firstMatch(text, /^<text\b[^>]*\sid="([^"]+)"/u);
    const verseLines = [];
    const poetryRegexp = /<poetry\b[^>]*>([\s\S]*?)<\/poetry>/gu;
    let poetryMatch;

    while ((poetryMatch = poetryRegexp.exec(textWithoutNotes)) != null) {
      const contentOffset = poetryMatch.index + poetryMatch[0].indexOf(poetryMatch[1]);
      const poetry = poetryContentForIndentation(
        text.slice(contentOffset, contentOffset + poetryMatch[1].length),
      );
      const poetryStart =
        textMatch.index +
        poetryMatch.index +
        poetryMatch[0].indexOf(poetryMatch[1]);
      const firstLine = lineNumberAt(context.lineStarts, poetryStart);

      poetry.split('\n').forEach((line, lineIndex) => {
        const indentation = poetryLineIndentation(line);
        if (indentation != null) {
          verseLines.push({
            indentation,
            line: firstLine + lineIndex,
            excerpt: line,
          });
        }
      });
    }

    if (verseLines.length < 2) {
      continue;
    }

    const commonIndentation = Math.min(
      ...verseLines.map(line => line.indentation),
    );
    if (commonIndentation === 0) {
      continue;
    }

    issues.push({
      file,
      line: verseLines[0].line,
      rule: 'common-poetry-indentation',
      severity: 'medium',
      textId,
      description: `${verseLines.length} verse lines share ${commonIndentation} columns of removable leading indentation.`,
      excerpt: verseLines[0].excerpt,
    });
  }

  return issues;
};

// Keep source offsets intact, but hide comments and notes from block discovery.
const findPoetrySpacingFindings = ({
  file,
  data,
  context = createTextContext(data),
}) => {
  const excludedRegions = [];
  const maskedData = data.replace(
    /<!--[\s\S]*?-->|<(note|footnote)\b[^>]*>[\s\S]*?<\/\1>/gu,
    (region, _tag, index) => {
      excludedRegions.push({ start: index, end: index + region.length });
      return region.replace(/[^\n]/g, '#');
    },
  );
  const issues = [];

  for (const text of textMatches(maskedData)) {
    const textId = firstMatch(text[0], /^<text\b[^>]*\sid="([^"]+)"/u);
    for (const block of text[0].matchAll(/<poetry\b[^>]*>([\s\S]*?)<\/poetry>/gu)) {
      const body = block[1];
      const bodyStart = text.index + block.index + block[0].indexOf('>') + 1;
      const gaps = [];

      for (const gap of body.matchAll(/(?<=\n)(?:[ \t\r]*\n)+/gu)) {
        const start = bodyStart + gap.index;
        const end = start + gap[0].length;
        if (
          excludedRegions.some(region => region.start < end && region.end > start) ||
          body.slice(0, gap.index).trim() === '' ||
          body.slice(gap.index + gap[0].length).trim() === ''
        ) {
          continue;
        }
        gaps.push({
          start,
          end,
          blankLines: gap[0].split('\n').length - 1,
          following: body.slice(gap.index + gap[0].length),
        });
      }

      const singleGaps = gaps.filter(gap => gap.blankLines === 1).length;
      const doubleGaps = gaps.filter(gap => gap.blankLines === 2);
      if (singleGaps < 4 || doubleGaps.length !== 1) {
        continue;
      }

      const gap = doubleGaps[0];
      // A standalone heading, speaker, ornament or final credit is allowed.
      const followingLines = gap.following.split('\n');
      const nextBlank = followingLines.findIndex(line => line.trim() === '');
      const segmentLength = nextBlank === -1 ? followingLines.length : nextBlank;
      if (segmentLength <= 1) {
        continue;
      }

      issues.push({
        file,
        line: lineNumberAt(context.lineStarts, gap.start),
        rule: 'isolated-double-poetry-gap',
        severity: 'medium',
        textId,
        description: `One double blank-line gap among ${singleGaps} single gaps in poetry; the following passage has more than one line.`,
        excerpt: context.lines[lineNumberAt(context.lineStarts, gap.end) - 1],
      });
    }
  }

  return issues;
};

const guillemetAtStart = /^[«»‹›]/u;
const titleTrailingPunctuationRule = 'title-trailing-punctuation';
const titleFieldsWithoutTrailingPunctuation = [
  'title',
  'indextitle',
  'toctitle',
  'breadcrumbtitle',
];

const ignoredTests = element =>
  (safeGetAttr(element, 'ignore-tests') ?? '')
    .split(',')
    .map(testName => testName.trim())
    .filter(testName => testName.length > 0);

const titleTextWithoutNotes = candidate => {
  const document = parseXMLFragment(`<content>${candidate.title}</content>`);
  ['footnote', 'note'].forEach(tagName => {
    getElementsByTagName(document, tagName).forEach(note => {
      note.parentNode.removeChild(note);
    });
  });
  return document.documentElement.textContent.trim();
};

const extractedTitleCandidate = (head, type) => {
  const element = getChildByTagName(head, type);
  const extracted = extractTitle(head, type);
  return extracted == null ? null : { ...extracted, element, type };
};

const titleIssue = ({ file, context, textId, candidate, rule, description }) => {
  const line = candidate.element.lineNumber;
  return {
    file,
    line,
    rule,
    severity: 'medium',
    textId,
    description,
    excerpt: context.lines[line - 1],
  };
};

const findLineLeadingPunctuationFindings = ({
  file,
  data,
  context = createTextContext(data),
}) => {
  const document = parseXMLFragment(data);
  return getElementsByTagName(document, 'line').flatMap(element => {
    const content = titleTextWithoutNotes({ title: element.toString() });
    if (/^[,.;:!?]/u.test(content) === false) {
      return [];
    }
    let owner = element.parentNode;
    while (owner != null && ['text', 'section', 'workhead'].includes(owner.tagName) === false) {
      owner = owner.parentNode;
    }
    return [titleIssue({
      file,
      context,
      textId: owner == null ? undefined : safeGetAttr(owner, 'id') ?? owner.tagName,
      candidate: { element },
      rule: 'line-leading-punctuation',
      description: 'line must not begin with a comma, period, semicolon, colon, exclamation mark, or question mark.',
    })];
  });
};

const headingCapitalizationRule = 'uppercase-heading';
const headingFields = [
  'title', 'indextitle', 'toctitle', 'linktitle', 'breadcrumbtitle',
  'subtitle', 'suptitle',
];

const headingText = element => {
  const copy = element.cloneNode(true);
  ['num', 'footnote', 'note'].forEach(tag => {
    getElementsByTagName(copy, tag).forEach(child => child.parentNode.removeChild(child));
  });
  return copy.textContent.trim();
};

const isUppercaseHeading = value => {
  // Roman numerals and sequences of initials are textual capitals.
  const words = value.match(/[\p{L}\p{M}]+/gu) ?? [];
  if (words.length === 0 || words.every(word =>
    [...word].length === 1 || /^[IVXLCDM]+$/u.test(word))) return false;
  return /\p{Lu}/u.test(value) === true && /\p{Ll}/u.test(value) === false;
};

const findTitleMetadataFindings = ({
  file,
  data,
  context = createTextContext(data),
}) => {
  const issues = [];
  const document = parseXMLFragment(data);
  const work = document.documentElement;
  const workhead = getChildByTagName(work, 'workhead');

  [workhead, ...getElementsByTagName(work, 'head')].forEach(head => {
    if (head == null) {
      return;
    }
    const owner = head.parentNode;
    const textId = head.tagName === 'workhead'
      ? 'workhead'
      : safeGetAttr(owner, 'id') ?? owner.tagName;
    if (ignoredTests(owner).includes(headingCapitalizationRule) === false) {
      getChildren(head).filter(child => headingFields.includes(child.tagName)).forEach(element => {
        const lines = getElementsByTagName(element, 'line');
        (lines.length > 0 ? lines : [element]).forEach(line => {
          if (isUppercaseHeading(headingText(line)) === true) {
            issues.push(titleIssue({
              file, context, textId, candidate: { element: line },
              rule: headingCapitalizationRule,
              description: `${element.tagName} must normalize typographic capitals to upper and lower case.`,
            }));
          }
        });
      });
    }
    getChildren(head).filter(child =>
      ['title', 'toctitle', 'indextitle', 'linktitle'].includes(child.tagName),
    ).forEach(element => {
      const type = element.tagName;
      const candidate = extractedTitleCandidate(head, type);
      const titleText = candidate == null ? '' : titleTextWithoutNotes(candidate);
      const isNumberOnly = /^(?:[0-9]+|[IVXLCDM]+)[.)]?$/u.test(titleText) === true &&
        /^[0-9]{4}$/u.test(titleText) === false;
      const isEmptyNumberedTitle = candidate?.prefix != null && titleText.length === 0;
      if (owner.tagName === 'text' && candidate != null &&
        (isNumberOnly === true || isEmptyNumberedTitle === true)) {
        issues.push(titleIssue({
          file,
          context,
          textId,
          candidate,
          rule: 'number-only-title',
          description: `${type} must not consist only of an Arabic or Roman numeral; use a num prefix with a meaningful title or first line.`,
        }));
      }
      const allowsFootnotes = ['title', 'toctitle'].includes(type);
      const allowedFormatting = type === 'toctitle'
        ? ['w', 'i']
        : [];
      const hasDisallowedMarkup = node => getChildren(node).some(child => {
        if (child.tagName === 'footnote') {
          return allowsFootnotes === false;
        }
        if (child.tagName === 'num') {
          return getChildren(child).length > 0;
        }
        return allowedFormatting.includes(child.tagName) === false ||
          hasDisallowedMarkup(child) === true;
      });
      if (hasDisallowedMarkup(element) === true) {
        issues.push(
          titleIssue({
            file,
            context,
            textId,
            candidate: { element, type },
            rule: 'title-markup',
            description: `${type} contains disallowed markup; only plain num prefixes${allowsFootnotes === true ? ', footnotes and o' : ''}${type === 'toctitle' ? ', w and i' : ''} are permitted.`,
          }),
        );
      }
    });
  });

  const checkTrailingPunctuation = ({ head, owner, textId }) => {
    if (head == null) {
      return;
    }
    if (ignoredTests(owner).includes('subtitle-slash') === false) {
      getChildren(head).filter(child => ['subtitle', 'suptitle'].includes(child.tagName)).forEach(element => {
        const lines = getElementsByTagName(element, 'line');
        (lines.length > 0 ? lines : [element]).forEach(line => {
          if (/\s\/\s/u.test(titleTextWithoutNotes({ title: line.toString() })) === true) {
            issues.push({
              ...titleIssue({
                file, context, textId, candidate: { element: line },
                rule: 'subtitle-slash',
                description: `${element.tagName} contains a spaced slash; check whether the source has separate lines and use line elements.`,
              }),
              severity: 'warning',
            });
          }
        });
      });
    }
    const punctuationIgnored = ignoredTests(owner).includes(titleTrailingPunctuationRule);

    [...titleFieldsWithoutTrailingPunctuation, 'linktitle', 'subtitle', 'suptitle'].forEach(type => {
      const candidate = extractedTitleCandidate(head, type);
      if (candidate == null) {
        return;
      }
      const title = titleTextWithoutNotes(candidate);
      const endsWithAllowedEllipsis = /(?:\.\s*){3,}$/u.test(title);
      const forbiddenComma = type !== 'title' && /,$/u.test(title) === true;
      const forbiddenOtherPunctuation = ['text', 'kalliopework'].includes(owner.tagName) === true &&
        punctuationIgnored === false &&
        titleFieldsWithoutTrailingPunctuation.includes(type) === true &&
        /[.:;]$/u.test(title) === true && endsWithAllowedEllipsis === false;
      if (forbiddenComma === true || forbiddenOtherPunctuation === true) {
        issues.push(
          titleIssue({
            file,
            context,
            textId,
            candidate,
            rule: titleTrailingPunctuationRule,
            description: forbiddenComma === true
              ? `${type} must not end with a comma.`
              : `${type} must not end with a period, colon, or semicolon.`,
          }),
        );
      }
    });

    const title = extractedTitleCandidate(head, 'title');
    const firstline = extractedTitleCandidate(head, 'firstline');
    const indextitle = extractedTitleCandidate(head, 'indextitle');
    const linktitle = extractedTitleCandidate(head, 'linktitle');
    const toctitle = extractedTitleCandidate(head, 'toctitle');
    const effectiveTitles = {
      toctitle: toctitle ?? title ?? firstline ?? linktitle,
      linktitle: effectiveTextTitles({ firstline, title, indextitle, linktitle }).linkTitle,
    };
    Object.entries(effectiveTitles).forEach(([type, candidate]) => {
      if (candidate == null || ['title', 'firstline'].includes(candidate.type) === false) {
        return;
      }
      if (/,$/u.test(titleTextWithoutNotes(candidate)) === true) {
        issues.push(titleIssue({
          file,
          context,
          textId,
          candidate,
          rule: titleTrailingPunctuationRule,
          description: `The effective ${type} must not end with a comma (inherited from ${candidate.type}).`,
        }));
      }
    });
  };

  [workhead, ...getElementsByTagName(work, 'head')].forEach(head => {
    if (head != null) {
      checkTrailingPunctuation({
        head,
        owner: head.parentNode,
        textId: head === workhead ? 'workhead' : safeGetAttr(head.parentNode, 'id'),
      });
    }
  });

  getElementsByTagName(document, 'text').forEach(text => {
    const head = getChildByTagName(text, 'head');
    const textId = safeGetAttr(text, 'id');
    const firstline = extractedTitleCandidate(head, 'firstline');
    const title = extractedTitleCandidate(head, 'title');
    const indextitle = extractedTitleCandidate(head, 'indextitle');
    const linktitle = extractedTitleCandidate(head, 'linktitle');
    const { indexTitle: indexCandidate, linkTitle: linkCandidate } =
      effectiveTextTitles({ firstline, title, indextitle, linktitle });

    if (
      safeGetAttr(text, 'skip-index') == null &&
      indexCandidate != null &&
      !/^[\p{L}\p{N}]/u.test(indexCandidate.title)
    ) {
      issues.push(
        titleIssue({
          file,
          context,
          textId,
          candidate: indexCandidate,
          rule: 'index-title-leading-character',
          description:
            'The effective index title must begin with a Unicode letter or number.',
        }),
      );
    }

    if (linkCandidate == null) {
      return;
    }
    if (linkCandidate.title.trim().length === 0) {
      issues.push(
        titleIssue({
          file,
          context,
          textId,
          candidate: linkCandidate,
          rule: 'empty-link-title',
          description: 'The effective link title must not be empty.',
        }),
      );
    } else if (linkCandidate.title !== linkCandidate.title.trim()) {
      issues.push(
        titleIssue({
          file,
          context,
          textId,
          candidate: linkCandidate,
          rule: 'link-title-surrounding-whitespace',
          description:
            'The effective link title must not have surrounding whitespace.',
        }),
      );
    } else if (guillemetAtStart.test(linkCandidate.title)) {
      issues.push(
        titleIssue({
          file,
          context,
          textId,
          candidate: linkCandidate,
          rule: 'link-title-leading-guillemet',
          description:
            'The effective link title must not begin with a guillemet.',
        }),
      );
    }
  });

  return issues;
};

const createTextContext = data => ({
  data,
  lines: data.split('\n'),
  lineStarts: lineStarts(data),
  withoutComments: stripXmlComments(data),
});

const parsePoetWorkFiles = (rootDir = process.cwd()) => {
  const fdirs = path.join(rootDir, 'fdirs');
  const poetIds = fs.existsSync(fdirs)
    ? fs
        .readdirSync(fdirs)
        .filter((poetId) => poetId.indexOf('.') === -1)
    : [];

  const metadata = [];
  const { workids } = discoverPoetFiles(poetIds, { rootDir });

  for (const poetId of poetIds) {
    const infoFilename = path.join(rootDir, 'fdirs', poetId, 'info.xml');
    if (!fileExists(infoFilename)) {
      throw new Error(`Missing info.xml in fdirs/${poetId}.`);
    }

    const infoData = loadText(infoFilename);
    if (infoData == null) {
      throw new Error(`Missing info.xml in fdirs/${poetId}.`);
    }

    const person = firstMatch(infoData, /(<person\b[^>]*>)/);
    if (person == null) {
      throw new Error(`fdirs/${poetId}/info.xml is malformed.`);
    }

    const lang = firstMatch(person, /\slang="([^"]+)"/);
    const bornOrBaptized =
      firstMatch(infoData, /<born>([\s\S]*?)<\/born>/) ??
      firstMatch(infoData, /<baptized>([\s\S]*?)<\/baptized>/);
    const bornYear = firstYear(bornOrBaptized);
    const works = workids.get(poetId);

    for (const workId of works) {
      const filename = `${poetId}/${workId}.xml`;
      metadata.push({
        filename: normalizeFileName(filename),
        lang,
        bornYear,
        workYear: parseIntOrNull(workId),
      });
    }
  }

  return metadata;
};

const collectTextIds = context =>
  Array.from(context.withoutComments.matchAll(
    /<(?:text|section)\b[^>]*\sid="([^"]+)"/g,
  )).map(
    (match) => ({
      id: match[1],
      line: lineNumberAt(context.lineStarts, match.index),
    })
  );

const collectTextAliases = context =>
  Array.from(context.withoutComments.matchAll(
    /<(?:text|section)\b[^>]*>/g,
  )).flatMap(
    (partMatch) => {
      const part = partMatch[0];
      const idMatch = part.match(/\sid="([^"]+)"/);
      const aliasesMatch = part.match(/\saliases="([^"]*)"/);

      if (idMatch == null || aliasesMatch == null) {
        return [];
      }

      return aliasesMatch[1]
        .split(',')
        .map(alias => alias.trim())
        .filter((alias) => alias.length > 0)
        .map((alias) => ({
          id: idMatch[1],
          alias,
          line: lineNumberAt(context.lineStarts, partMatch.index),
        }));
    }
  );

const checkNotesGroups = (filename, context) => {
  const { data } = context;
  const headRegexp = /<(workhead|head)>[\s\S]*?<\/\1>/g;
  const idRegexp = /<(?:text|section)[^>]*\sid="([^"]+)"/g;
  let currentId = 'workhead';
  const ids = Array.from(data.matchAll(idRegexp));
  let idIndex = 0;
  let headMatch;

  while ((headMatch = headRegexp.exec(data)) != null) {
    while (idIndex < ids.length && ids[idIndex].index < headMatch.index) {
      currentId = ids[idIndex][1];
      idIndex += 1;
    }
    const notesGroups = headMatch[0].match(/<notes>/g) || [];
    if (notesGroups.length > 1) {
      return {
        file: filename,
        line: lineNumberAt(context.lineStarts, headMatch.index),
        rule: 'notes-groups',
        severity: 'high',
        description: `${filename} ${currentId} has ${notesGroups.length} <notes> groups.`,
        excerpt: headMatch[0].slice(0, 120),
      };
    }
  }

  return null;
};

const findMissingModernFrenchSpacing = data => {
  const textData = stripXmlComments(data).replace(
    /<picture\b[\s\S]*?<\/picture>/g,
    ''
  );
  const lines = textData.split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    const text = lines[i].replace(/<[^>]+>/g, '');
    const match = text.match(/\S([?!;:])/);
    if (match != null) {
      return {
        file: '',
        line: i + 1,
        sign: match[1],
        text: lines[i],
      };
    }
  }

  return null;
};

const ignoredTestsAtLine = context => {
  const partRegexp = /<(\/?)(?:text|section)\b[^>]*>/g;
  const ignoredAtLine = [];
  const ignoredStack = [];
  let partIndex = 0;
  const withoutComments = context.data.replace(/<!--[\s\S]*?-->/gu,
    comment => comment.replace(/[^\n]/g, ' '));
  const parts = Array.from(withoutComments.matchAll(partRegexp));

  context.lineStarts.forEach(lineStart => {
    while (partIndex < parts.length && parts[partIndex].index <= lineStart) {
      const part = parts[partIndex];
      if (part[1] === '/') {
        ignoredStack.pop();
      } else if (/\/\s*>$/u.test(part[0]) === false) {
        const ignoreTestsMatch = part[0].match(/\signore-tests="([^"]*)"/);
        ignoredStack.push(ignoreTestsMatch == null
          ? []
          : ignoreTestsMatch[1].split(',')
              .map(testName => testName.trim())
              .filter(testName => testName.length > 0));
      }
      partIndex += 1;
    }
    ignoredAtLine.push(ignoredStack.at(-1) ?? []);
  });

  return ignoredAtLine;
};

const regexps = [
  { testName: 'caret', regexp: /\^/ },
  { testName: 'leading-comma', regexp: /^,[a-zæøåA-ZÆØÅ]/m },
  { testName: 'leading-period', regexp: /^\.[a-zæøåA-ZÆØÅ]/m },
  {
    testName: 'period-space',
    regexp: /[a-zæøå] \.[^\.]/,
    whitelist: [/\. \. \./],
  },
  { testName: 'leading-dash', regexp: /^-[a-zæøåA-ZÆØÅ]/m },
  {
    testName: 'empty-firstline',
    regexp: /<firstline>[^\S\r\n]*<\/firstline>/,
  },
  {
    testName: 'firstline-trailing-punctuation',
    regexp: /<firstline>[^<]*[.,;:]\s*<\/firstline>/,
    whitelist: [/<firstline>[^<]*\.\s+\.\s+\.\s*<\/firstline>/],
  },
  {
    testName: 'firstline-leading-punctuation',
    regexp: /<firstline>[^\S\r\n]*[^\p{L}\p{N}\s<]/u,
  },
  { testName: 'missing-source-pages', regexp: /<source pages=""\/>/ },
  { testName: 'dot-followed-by-lowercase', regexp: /^.*[^\.]\.\s*[a-z;]\s*$/ },
  {
    testName: 'loose-letters',
    regexp: / [a-hj-np-z]\s*$/m,
    onlylangs: ['da'],
  },
  {
    testName: 'loose-letters',
    regexp: / [b-z]\s*$/m,
    onlylangs: ['en'],
  },
  {
    testName: 'comma-missing-space',
    regexp: /[a-zæøå],[a-zæøå]/,
    whitelist: [/<keywords>/, /<quality>/, /\signore-tests="[^"]*,/],
  },
  {
    testName: 'm-ellipsis',
    regexp: /mmm/,
    whitelist: [/<note\b[^>]*>.*\]/],
  },
  { testName: 'space-before-comma', regexp: /\s,\s*$/m },
  {
    testName: 'space-before-exclamation',
    regexp: /\s!\s*$/m,
    ignorelangs: ['fr'],
  },
  {
    testName: 'space-before-question',
    regexp: /\s\?\s*$/m,
    ignorelangs: ['fr'],
  },
  {
    testName: 'space-before-semicolon',
    regexp: /\s;\s*$/m,
    ignorelangs: ['fr'],
  },
  {
    testName: 'lll',
    regexp: /lll/,
    whitelist: [/allliebe/i, /chrystalllabyrinth/i],
  },
  { testName: 'comma-semicolon', regexp: /,;/ },
  { testName: 'comma-period', regexp: /,\./ },
  {
    testName: 'comma-comma',
    regexp: /;,/,
    whitelist: [/&/],
  },
  {
    testName: 'smaa',
    regexp: /aaa/,
    whitelist: [
      /[Ss]maaalfer/,
      /Smaaarbeider/,
      /<note\b[^>]*>.*\]/,
      /[Uu]paaagtet/,
      /Koleraaar/,
      /Græsstraaarme/,
    ],
  },
  { testName: 'sss', regexp: /sss/ },
  {
    testName: 'space-before-comma-with-markup',
    regexp: / ,[^,]/,
    whitelist: [/<metrik>/],
  },
];

const shouldCheckRule = (rule, lang) => {
  const ignorelangs = rule.ignorelangs || [];
  const onlylangs = rule.onlylangs || [];

  if (ignorelangs.indexOf(lang) > -1) {
    return false;
  }
  if (onlylangs.length > 0 && onlylangs.indexOf(lang) === -1) {
    return false;
  }

  return true;
};

const findPoemLineFindingsInText = ({
  file,
  data,
  lang,
  shouldUseModernFrenchPunctuationSpacing,
  context = createTextContext(data),
}) => {
  const issues = [];
  const ignoredTests = ignoredTestsAtLine(context);
  const checkedData = removeRegionContentKeepingLines(data, /<!--[\s\S]*?-->/gu);
  const lineData = checkedData.split('\n');

  const duplicateMarker = /\*+\)\s*<footnote\b|<footnote\b[^>]*>\s*\*+\)/gu;
  for (const match of checkedData.matchAll(duplicateMarker)) {
    const line = checkedData.slice(0, match.index).split('\n').length;
    issues.push({
      file, line, rule: 'duplicate-footnote-marker', severity: 'medium',
      description: 'Remove the printed marker when using a footnote element.',
      excerpt: lineData[line - 1],
    });
  }

  for (const rule of regexps) {
    const regexp = rule.regexp;
    const whitelist = rule.whitelist || [];

    if (!shouldCheckRule(rule, lang)) {
      continue;
    }
    if (!regexp) {
      continue;
    }

    if (regexp.test(checkedData)) {
      lineData.forEach((line, lineIndex) => {
        if (
          regexp.test(line) &&
          (rule.testName == null ||
            ignoredTests[lineIndex].indexOf(rule.testName) === -1) &&
          !whitelist.find((w) => w.test(line))
        ) {
          issues.push({
            file,
            line: lineIndex + 1,
            rule: rule.testName ?? `regex:${regexp}`,
            severity: 'medium',
            description: `'${regexp}' found in xml`,
            excerpt: line,
          });
        }
      });
    }
  }

  if (shouldUseModernFrenchPunctuationSpacing) {
    const missingFrenchSpacing = findMissingModernFrenchSpacing(data);
    if (missingFrenchSpacing != null) {
      issues.push({
        file,
        line: missingFrenchSpacing.line,
        rule: 'missing-modern-french-spacing',
        severity: 'medium',
        description: `French spacing missing before '${missingFrenchSpacing.sign}'`,
        excerpt: missingFrenchSpacing.text,
      });
    }
  }

  issues.push(
    ...findCommonPoetryIndentationFindings({ file, data, context }),
    ...findPoetrySpacingFindings({ file, data, context }),
    ...findTitleMetadataFindings({ file, data, context }),
    ...findLineLeadingPunctuationFindings({ file, data, context }),
  );

  return issues;
};

const formatPoemLineIssue = issue =>
  `${issue.file}:${issue.line} ${issue.rule}: ${issue.description} [${issue.excerpt}]`;

const collectPoemLineQualityFindings = ({
  rootDir = process.cwd(),
  files = null,
  minDate = null,
  facsimileOnly = false,
} = {}) => {
  const fileMetadata = parsePoetWorkFiles(rootDir);
  const allowedFiles = files == null
    ? null
    : new Set(files.map((filename) => normalizeFileName(filename)));

  const issues = [];
  const fileByFilename = new Map();
  const textIdLocations = new Map();
  const aliasLocations = new Map();

  for (const item of fileMetadata) {
    const relativePath = path.join('fdirs', item.filename);
    const fullpath = path.join(rootDir, relativePath);
    const data = loadText(fullpath);
    if (data == null) {
      throw new Error(`Missing file ${relativePath}.`);
    }
    if (facsimileOnly && !hasPdfFacsimile(data)) {
      continue;
    }
    const filteredData = filterTextDataByMinDate(data, minDate);
    fileByFilename.set(item.filename, {
      data: filteredData,
      context: createTextContext(filteredData),
      ...item,
      path: relativePath,
    });
  }

  const textIds = flatten(
    Array.from(fileByFilename.entries()).map(([filename, entry]) =>
      collectTextIds(entry.context).map(textId => ({
        ...textId,
        file: filename,
      })),
    ),
  );

  const aliases = flatten(
    Array.from(fileByFilename.entries()).map(([filename, entry]) =>
      collectTextAliases(entry.context).map(alias => ({
        ...alias,
        file: filename,
      })),
    ),
  );

  textIds.forEach(({ id, line, file }) => {
    const existing = textIdLocations.get(id);
    if (existing != null) {
      issues.push({
        file,
        line,
        rule: 'duplicate-text-id',
        severity: 'high',
        description: `Text id "${id}" is used in both ${existing.file} and ${file}.`,
        excerpt: '',
      });
    } else {
      textIdLocations.set(id, { file, line });
    }
  });

  aliases.forEach(({ alias, id, line, file }) => {
    const existing = aliasLocations.get(alias);
    if (existing != null) {
      issues.push({
        file,
        line,
        rule: 'duplicate-text-alias',
        severity: 'high',
        description: `Text alias "${alias}" is used by both ${existing.file}:${existing.id} and ${file}:${id}.`,
        excerpt: '',
      });
    } else {
      aliasLocations.set(alias, { file, id, line });
    }
  });

  aliasLocations.forEach((aliasInfo, alias) => {
    const textIdLocation = textIdLocations.get(alias);
    if (textIdLocation != null) {
      issues.push({
        file: aliasInfo.file,
        line: aliasInfo.line,
        rule: 'alias-conflicts-with-text-id',
        severity: 'high',
        description: `Text alias "${alias}" in ${aliasInfo.file}:${aliasInfo.id} conflicts with text id in ${textIdLocation.file}.`,
        excerpt: '',
      });
    }
  });

  Array.from(fileByFilename.entries()).forEach(([filename, entry]) => {
    if (allowedFiles != null && !allowedFiles.has(filename)) {
      return;
    }

    const notesIssue = checkNotesGroups(entry.path, entry.context);
    if (notesIssue != null) {
      issues.push({
        ...notesIssue,
        file: entry.path,
      });
    }

    const shouldUseModernFrenchPunctuationSpacing =
      entry.lang === 'fr' &&
      ((entry.bornYear != null && entry.bornYear >= 1800) ||
        (entry.workYear != null && entry.workYear >= 1800));

    issues.push(
      ...findPoemLineFindingsInText({
        file: entry.path,
        data: entry.data,
        context: entry.context,
        lang: entry.lang,
        shouldUseModernFrenchPunctuationSpacing,
      })
    );
  });

  return issues;
};

export {
  collectPoemLineQualityFindings,
  findCommonPoetryIndentationFindings,
  findPoetrySpacingFindings,
  findTitleMetadataFindings,
  findLineLeadingPunctuationFindings,
  formatPoemLineIssue,
  findPoemLineFindingsInText,
  parsePoetWorkFiles,
};
