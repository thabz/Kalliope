#!/usr/bin/env node

import fs from 'fs';
import { compareReadingOrder, sameFragment, sourceIdentity } from './poetry-fragments.js';
import { fileURLToPath } from 'url';

const defaultThresholds = {
  extraBoundaryMaxRatio: 1.1,
  alignedMaxRatio: 1.25,
  boundaryMinRatio: 1.4,
};

const median = values => {
  if (values.length === 0) return null;
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
};

const leastSquaresSlope = points => {
  if (points.length < 3) return null;
  const meanX = points.reduce((sum, point) => sum + point.x, 0) / points.length;
  const meanY = points.reduce((sum, point) => sum + point.y, 0) / points.length;
  const denominator = points.reduce(
    (sum, point) => sum + (point.x - meanX) ** 2,
    0
  );
  if (denominator === 0) return null;
  return points.reduce(
    (sum, point) => sum + (point.x - meanX) * (point.y - meanY),
    0
  ) / denominator;
};

const estimatePageRotation = lines => {
  const maximumSlope = Math.tan(10 * Math.PI / 180);
  const wordSlopes = lines
    .map(line => line.rotationSlope)
    .filter(slope => Number.isFinite(slope) && Math.abs(slope) <= maximumSlope);
  if (wordSlopes.length >= 2) {
    const slope = median(wordSlopes);
    return { angle: Math.atan(slope), basis: 'ocr_words' };
  }

  const pairSlopes = [];
  lines.forEach((left, index) => {
    lines.slice(index + 1).forEach(right => {
      const deltaY = right.top - left.top;
      if (Math.abs(deltaY) < Math.max(left.height, right.height)) return;
      const slope = -(right.left - left.left) / deltaY;
      if (Math.abs(slope) <= maximumSlope) pairSlopes.push(slope);
    });
  });
  const slope = median(pairSlopes) ?? 0;
  return { angle: Math.atan(slope), basis: pairSlopes.length > 0 ? 'line_starts' : 'none' };
};

const levelPoint = (x, y, angle) => ({
  x: x * Math.cos(angle) + y * Math.sin(angle),
  y: -x * Math.sin(angle) + y * Math.cos(angle),
});

const finiteNumber = (value, field) => {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    throw new TypeError(`OCR-linjens ${field} skal være et tal.`);
  }
  return number;
};

const normalizeLine = (line, index) => {
  if (line == null || typeof line !== 'object' || Array.isArray(line)) {
    throw new TypeError('Hver OCR-linje skal være et objekt.');
  }
  const text = String(line.text ?? '').trim();
  if (text === '') return null;
  return {
    ...line,
    inputIndex: index,
    page: finiteNumber(line.page ?? 1, 'page'),
    left: finiteNumber(line.left, 'left'),
    top: finiteNumber(line.top, 'top'),
    width: finiteNumber(line.width, 'width'),
    height: finiteNumber(line.height, 'height'),
    centreX: Number(line.centre_x ?? line.left + line.width / 2),
    centreY: Number(line.centre_y ?? line.top + line.height / 2),
    rotationSlope: line.rotation_slope == null
      ? null
      : finiteNumber(line.rotation_slope, 'rotation_slope'),
    physicalLineSpan: Math.max(
      1,
      Math.round(finiteNumber(line.physical_line_span ?? 1, 'physical_line_span'))
    ),
    text,
  };
};

const parseTesseractTsv = tsv => {
  if (typeof tsv !== 'string') {
    throw new TypeError('TSV-input skal være en streng.');
  }
  const rows = tsv.replace(/\r\n?/gu, '\n').split('\n');
  const header = rows.shift()?.split('\t') ?? [];
  const required = [
    'level', 'page_num', 'block_num', 'par_num', 'line_num', 'word_num',
    'left', 'top', 'width', 'height', 'conf', 'text',
  ];
  const indexes = Object.fromEntries(
    required.map(field => [field, header.indexOf(field)])
  );
  const missing = required.filter(field => indexes[field] === -1);
  if (missing.length > 0) {
    throw new Error(`TSV-headeren mangler: ${missing.join(', ')}.`);
  }

  const pageBoxes = new Map();
  rows.forEach(row => {
    if (row.trim() === '') return;
    const fields = row.split('\t');
    if (fields[indexes.level] !== '1') return;
    pageBoxes.set(finiteNumber(fields[indexes.page_num], 'page_num'), {
      left: finiteNumber(fields[indexes.left], 'left'),
      width: finiteNumber(fields[indexes.width], 'width'),
    });
  });

  const groups = new Map();
  rows.forEach(row => {
    if (row.trim() === '') return;
    const fields = row.split('\t');
    if (fields[indexes.level] !== '5') return;
    const text = fields.slice(indexes.text).join('\t').trim();
    if (text === '') return;
    const key = [
      fields[indexes.page_num], fields[indexes.block_num],
      fields[indexes.par_num], fields[indexes.line_num],
    ].join(':');
    const word = {
      word: finiteNumber(fields[indexes.word_num], 'word_num'),
      left: finiteNumber(fields[indexes.left], 'left'),
      top: finiteNumber(fields[indexes.top], 'top'),
      width: finiteNumber(fields[indexes.width], 'width'),
      height: finiteNumber(fields[indexes.height], 'height'),
      confidence: finiteNumber(fields[indexes.conf], 'conf'),
      text,
    };
    const page = finiteNumber(fields[indexes.page_num], 'page_num');
    const pageBox = pageBoxes.get(page);
    if (pageBox != null) {
      const centre = word.left + word.width / 2;
      const relativeCentre = (centre - pageBox.left) / pageBox.width;
      const inOuterTenth = relativeCentre < 0.1 || relativeCentre > 0.9;
      const lowConfidence = word.confidence < 60;
      const hasLetterOrNumber = /[\p{L}\p{N}]/u.test(text);
      const uncertainSingleGlyph =
        text.replace(/[^\p{L}\p{N}]/gu, '').length <= 1 &&
        word.confidence < 85;
      const narrowFringeArtifact =
        word.width / pageBox.width < 0.02 &&
        inOuterTenth &&
        (lowConfidence || uncertainSingleGlyph || !hasLetterOrNumber);
      const shortFringeArtifact =
        text.replace(/[^\p{L}\p{N}]/gu, '').length <= 3 &&
        word.width / pageBox.width < 0.04 &&
        inOuterTenth &&
        (lowConfidence || !hasLetterOrNumber);
      const extremeFringeArtifact =
        (relativeCentre < 0.02 || relativeCentre > 0.98) &&
        (lowConfidence || !hasLetterOrNumber);
      if (
        extremeFringeArtifact || narrowFringeArtifact || shortFringeArtifact
      ) {
        return;
      }
    }
    const group = groups.get(key) ?? {
      page,
      words: [],
    };
    group.words.push(word);
    groups.set(key, group);
  });

  return [...groups.values()].map(group => {
    const words = group.words.sort((left, right) => left.word - right.word);
    const left = Math.min(...words.map(word => word.left));
    const top = Math.min(...words.map(word => word.top));
    const right = Math.max(...words.map(word => word.left + word.width));
    const bottom = Math.max(...words.map(word => word.top + word.height));
    const centres = words.map(word => ({
      x: word.left + word.width / 2,
      y: word.top + word.height / 2,
    }));
    const rotationSlope =
      Math.max(...centres.map(point => point.x)) -
        Math.min(...centres.map(point => point.x)) >= 100
        ? leastSquaresSlope(centres)
        : null;
    const firstWord = words[0];
    return {
      original_words: words.map(word => ({ ...word })),
      page: group.page,
      left,
      top,
      width: right - left,
      height: bottom - top,
      anchor_left: firstWord.left,
      anchor_center_y: firstWord.top + firstWord.height / 2,
      centre_x: (left + right) / 2,
      centre_y: (top + bottom) / 2,
      ...(rotationSlope == null ? {} : { rotation_slope: rotationSlope }),
      text: words.map(word => word.text).join(' '),
    };
  });
};

const stanzaLengths = (lineCount, boundaries) => {
  const lengths = [];
  let previous = 0;
  [...boundaries, lineCount].forEach(boundary => {
    lengths.push(boundary - previous);
    previous = boundary;
  });
  return lengths;
};

const analyzeStanzaGeometry = input => {
  if (input == null || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('Input skal være et JSON-objekt med feltet "lines".');
  }
  if (!Array.isArray(input.lines)) {
    throw new TypeError('Inputfeltet "lines" skal være en liste.');
  }

  const thresholds = {
    extraBoundaryMaxRatio: Number(
      input.thresholds?.extra_boundary_max_ratio ??
        defaultThresholds.extraBoundaryMaxRatio
    ),
    alignedMaxRatio: Number(
      input.thresholds?.aligned_max_ratio ?? defaultThresholds.alignedMaxRatio
    ),
    boundaryMinRatio: Number(
      input.thresholds?.boundary_min_ratio ?? defaultThresholds.boundaryMinRatio
    ),
  };
  if (
    !Number.isFinite(thresholds.extraBoundaryMaxRatio) ||
    !Number.isFinite(thresholds.alignedMaxRatio) ||
    !Number.isFinite(thresholds.boundaryMinRatio) ||
    thresholds.extraBoundaryMaxRatio <= 1 ||
    thresholds.alignedMaxRatio < thresholds.extraBoundaryMaxRatio ||
    thresholds.boundaryMinRatio <= thresholds.alignedMaxRatio
  ) {
    throw new RangeError(
      'Geometritærsklerne skal opfylde 1 < extra_boundary_max_ratio <= aligned_max_ratio < boundary_min_ratio.'
    );
  }

  const lines = input.lines
    .map(normalizeLine)
    .filter(Boolean)
    .sort(compareReadingOrder)
    .map((line, index) => ({ ...line, verseLine: sourceIdentity(line, index + 1) }));
  const identities = lines.map(line => line.verseLine);
  if (identities.some(id => !Number.isInteger(id) || id < 1) || new Set(identities).size !== identities.length) {
    throw new TypeError('source_verse_line identities must be unique positive integers.');
  }
  const completeIdentitySequence = identities.every((id, index) => id === index + 1);
  const comparesWithXml = input.observed_boundaries != null;
  const observedBoundaries = new Set(input.observed_boundaries ?? []);
  [...observedBoundaries].forEach(boundary => {
    if (!Number.isInteger(boundary) || boundary < 1 || !lines.some(line => line.verseLine === boundary) || !lines.some(line => line.verseLine > boundary)) {
      throw new RangeError(
        'Alle observed_boundaries skal være gyldige verslinjenumre før sidste linje.'
      );
    }
  });

  const pageNumbers = [...new Set(lines.map(line => line.page))];
  const pageLineGroups = new Map(
    pageNumbers.map(page => [page, lines.filter(line => line.page === page)])
  );
  const globalDeltas = [...pageLineGroups.values()].flatMap(pageLines =>
    pageLines.slice(0, -1)
      .map((line, index) => sameFragment(line, pageLines[index + 1]) &&
        pageLines[index + 1].verseLine === line.verseLine + 1
        ? (pageLines[index + 1].top - line.top) / line.physicalLineSpan : null
      )
      .filter(delta => delta > 0)
  );
  const globalPitch = median(globalDeltas);
  const pages = [];
  const allGaps = [];
  pageNumbers.forEach(page => {
    const pageLines = pageLineGroups.get(page);
    const rotation = estimatePageRotation(pageLines);
    const levelledLines = pageLines.map(line => ({
      ...line,
      levelledY: levelPoint(
        line.centreX,
        line.centreY,
        rotation.angle
      ).y,
    }));
    const rawGaps = levelledLines.slice(0, -1).map((line, index) => ({
      after: line,
      before: levelledLines[index + 1],
      delta: levelledLines[index + 1].levelledY - line.levelledY,
    })).filter(gap => sameFragment(gap.after, gap.before) &&
      gap.before.verseLine === gap.after.verseLine + 1 && gap.delta > 0);
    const pagePitch = median(rawGaps.map(gap =>
      gap.delta / gap.after.physicalLineSpan
    ));
    const usesWorkFallback = rawGaps.length < 2 && pageNumbers.length > 1;
    const normalPitch = usesWorkFallback ? globalPitch : pagePitch;
    const gaps = rawGaps.map(gap => {
      const ratio = normalPitch == null
        ? null
        : gap.delta / normalPitch - (gap.after.physicalLineSpan - 1);
      const classification = ratio == null
        ? 'insufficient_evidence'
        : ratio <= thresholds.alignedMaxRatio
          ? 'continuous'
          : ratio >= thresholds.boundaryMinRatio
            ? 'boundary'
            : 'ambiguous';
      const result = {
        page,
        after_verse_line: gap.after.verseLine,
        before_text: gap.after.text,
        after_text: gap.before.text,
        top_delta: gap.delta,
        preceding_physical_line_span: gap.after.physicalLineSpan,
        normal_line_pitch: normalPitch,
        ratio: ratio == null ? null : Number(ratio.toFixed(3)),
        classification,
      };
      allGaps.push(result);
      return result;
    });
    pages.push({
      page,
      line_count: pageLines.length,
      normal_line_pitch: normalPitch,
      pitch_basis: usesWorkFallback ? 'work' : 'page',
      rotation_degrees: Number((rotation.angle * 180 / Math.PI).toFixed(4)),
      rotation_basis: rotation.basis,
      gaps,
    });
  });

  const suggestedBoundaries = allGaps
    .filter(gap => gap.classification === 'boundary')
    .map(gap => gap.after_verse_line);
  const unresolvedSeams = lines.slice(0, -1).flatMap((line, index) => {
    const next = lines[index + 1];
    return !sameFragment(line, next) || next.verseLine !== line.verseLine + 1 ? [{
      type: 'unresolved_physical_seam', after_verse_line: line.verseLine,
      before_verse_line: next.verseLine, from_fragment: line.fragment_id ?? null,
      to_fragment: next.fragment_id ?? null, observed_boundary: observedBoundaries.has(line.verseLine),
      reason: 'Different physical fragments/pages or missing source identity; no vertical gap measurement.',
    }] : [];
  });
  const unresolvedAssignments = lines.filter(line => line.fragment_assignment != null &&
    line.fragment_assignment !== 'assigned').map(line => ({ type: 'unresolved_fragment_assignment',
      verse_line: line.verseLine, assignment: line.fragment_assignment }));
  const candidates = [...unresolvedSeams, ...unresolvedAssignments];
  allGaps.forEach(gap => {
    const observed = observedBoundaries.has(gap.after_verse_line);
    if (gap.classification === 'boundary' && !comparesWithXml) {
      candidates.push({
        type: 'possible_stanza_boundary',
        after_verse_line: gap.after_verse_line,
        page: gap.page,
        confidence: 'strong',
        ratio: gap.ratio,
        reason: `Den målte linjeafstand er ${gap.ratio} gange den normale linjeafstand.`,
      });
    } else if (gap.classification === 'boundary' && !observed) {
      candidates.push({
        type: 'possible_missing_boundary',
        after_verse_line: gap.after_verse_line,
        page: gap.page,
        confidence: 'strong',
        ratio: gap.ratio,
        reason: `Den målte linjeafstand er ${gap.ratio} gange den normale linjeafstand.`,
      });
    } else if (
      gap.classification === 'continuous' && comparesWithXml && observed
    ) {
      const strong = gap.ratio <= thresholds.extraBoundaryMaxRatio;
      candidates.push({
        type: strong
          ? 'possible_extra_boundary'
          : 'ambiguous_boundary_geometry',
        after_verse_line: gap.after_verse_line,
        page: gap.page,
        confidence: strong ? 'strong' : 'possible',
        ratio: gap.ratio,
        observed_boundary: true,
        reason: strong
          ? `XML har en strofegrænse, men den målte linjeafstand er kun ${gap.ratio} gange normalen.`
          : `XML har en strofegrænse, men afstanden ligger mellem tærsklerne for en sikkert overflødig og en sikker grænse (${thresholds.extraBoundaryMaxRatio}–${thresholds.boundaryMinRatio}).`,
      });
    } else if (gap.classification === 'ambiguous') {
      candidates.push({
        type: 'ambiguous_boundary_geometry',
        after_verse_line: gap.after_verse_line,
        page: gap.page,
        confidence: 'possible',
        ratio: gap.ratio,
        observed_boundary: observed,
        reason: `Den målte linjeafstand ligger mellem tærsklerne (${thresholds.alignedMaxRatio}–${thresholds.boundaryMinRatio}).`,
      });
    }
  });

  return {
    status: lines.length < 3
      ? 'insufficient_evidence'
      : candidates.length > 0
        ? 'candidates_found'
        : 'no_candidates',
    line_count: lines.length,
    thresholds: {
      extra_boundary_max_ratio: thresholds.extraBoundaryMaxRatio,
      aligned_max_ratio: thresholds.alignedMaxRatio,
      boundary_min_ratio: thresholds.boundaryMinRatio,
    },
    unresolved_seams: unresolvedSeams,
    suggested_boundaries: suggestedBoundaries,
    suggested_stanza_lengths: completeIdentitySequence ? stanzaLengths(lines.length, suggestedBoundaries) : null,
    source_identity_complete: completeIdentitySequence,
    pages,
    candidates,
  };
};

const runCli = () => {
  const inputPath = process.argv[2];
  if (inputPath == null) {
    console.error('Brug: node analyze-stanza-geometry.js INPUT.json|OCR.tsv');
    process.exitCode = 1;
    return;
  }
  const source = fs.readFileSync(inputPath, 'utf8');
  const input = inputPath.toLowerCase().endsWith('.tsv')
    ? { lines: parseTesseractTsv(source) }
    : JSON.parse(source);
  process.stdout.write(`${JSON.stringify(analyzeStanzaGeometry(input), null, 2)}\n`);
};

if (process.argv[1] === fileURLToPath(import.meta.url)) runCli();

export {
  analyzeStanzaGeometry,
  estimatePageRotation,
  levelPoint,
  parseTesseractTsv,
};
