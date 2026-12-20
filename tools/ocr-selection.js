import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import {
  commandVersion, createBundleRecord, exactNormalize, frakturLanguage,
  levenshtein, pdfPageCount, preparePages, readJson, readJsonLines, runCommand, scoutPage,
  selectDensePages, sha256File, writeJson,
} from '../.agents/skills/prepare-fraktur-ocr/scripts/fraktur-ocr.js';

export const reportName = 'ocr-selection.json';
export const samplePlanName = 'sample-plan.json';

const samplePartitionsCount = 5;
const initialCandidatesPerPartition = 5;
const expansionCandidatesPerPartition = 5;
const satisfactoryCharacterCount = 500;
const firstPagesToSkip = 5;

export const discoverModels = (languages, roots, extra = {}) => {
  const models = [];
  const selected = new Set([...languages].filter(name => /^(dan|frk|script\/Latin)$|fraktur|danish|^dan[-_]/iu.test(name)));
  for (const language of extra.tesseract ?? []) {
    if (languages.has(language) === false) throw new Error(`Mangler Tesseract-model ${language}`);
    selected.add(language);
  }
  for (const language of [...selected].sort()) {
    models.push({ engine: 'tesseract', language, psm: 3 });
  }
  const files = new Set((extra.kraken ?? []).map(filename => path.resolve(filename)));
  for (const root of roots) {
    if (fs.existsSync(root) === false) continue;
    for (const name of fs.readdirSync(root, { recursive: true })) {
      if (/\.(mlmodel|safetensors)$/iu.test(name) && /segment|baseline/iu.test(path.basename(name)) === false) {
        files.add(path.join(root, name));
      }
    }
  }
  const seen = new Set();
  for (const filename of [...files].sort()) {
    const hash = sha256File(filename);
    if (seen.has(hash) === true) continue;
    seen.add(hash);
    models.push({ engine: 'kraken', filename, sha256: hash });
  }
  if (models.length < 2) throw new Error('Der kræves mindst to OCR-modeller.');
  return models;
};

const configuration = root => {
  const filename = path.join(root, 'models.json');
  return fs.existsSync(filename) ? readJson(filename) : {};
};

const tesseractInventory = () => {
  const { stdout, stderr } = runCommand('tesseract', ['--list-langs']);
  const listing = stdout + '\n' + stderr;
  const directory = /"([^"]+)"/u.exec(listing)?.[1] ?? process.env.TESSDATA_PREFIX;
  if (directory == null) throw new Error('Angiv TESSDATA_PREFIX for at identificere modelvægtfilerne.');
  return { directory, languages: new Set(listing.split(/\r?\n/u).map(line => line.trim()).filter(line => /^[\w./-]+$/u.test(line))) };
};

const candidates = root => {
  const home = os.homedir();
  const roots = [
    path.join(process.env.XDG_DATA_HOME ?? path.join(home, '.local/share'), 'htrmopo'),
    path.join(home, 'Library/Application Support/htrmopo'),
  ];
  const { directory, languages } = tesseractInventory();
  const models = discoverModels(languages, roots, configuration(root));
  const versions = new Map();
  for (const model of models) {
    if (versions.has(model.engine) === false) versions.set(model.engine, commandVersion(model.engine));
    model.version = versions.get(model.engine);
    if (model.engine === 'tesseract') {
      model.sha256 = sha256File(path.join(directory, model.language + '.traineddata'));
    }
  }
  return models;
};

const validateSampleSize = size => {
  if (Number.isInteger(size) === false || size < 5) throw new Error('sample_size skal være mindst 5.');
  return size;
};

const sha256Text = value => createHash('sha256').update(value).digest('hex');

const seededShuffle = (values, seedText) => {
  let state = Number.parseInt(sha256Text(seedText).slice(0, 8), 16) >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
  const shuffled = [...values];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const other = Math.floor(next() * (index + 1));
    const current = shuffled[index];
    shuffled[index] = shuffled[other];
    shuffled[other] = current;
  }
  return shuffled;
};

export const samplePartitions = pageCount => {
  if (Number.isInteger(pageCount) === false || pageCount < 1) {
    throw new Error('PDF-sidetallet skal være et positivt heltal.');
  }
  const relevantFromPdfPage = pageCount > firstPagesToSkip ? firstPagesToSkip + 1 : 1;
  const relevantCount = pageCount - relevantFromPdfPage + 1;
  const partitions = [];
  for (let interval = 0; interval < samplePartitionsCount; interval += 1) {
    const fromPdfPage = relevantFromPdfPage + Math.floor(interval * relevantCount / samplePartitionsCount);
    const toPdfPage = relevantFromPdfPage + Math.floor((interval + 1) * relevantCount / samplePartitionsCount) - 1;
    const pdfPages = [];
    for (let pdfPage = fromPdfPage; pdfPage <= toPdfPage; pdfPage += 1) pdfPages.push(pdfPage);
    partitions.push({ interval: interval + 1, fromPdfPage, toPdfPage, pdfPages });
  }
  return partitions;
};

export const createSamplePlanner = (pageCount, pdfSha256, sampleSize = 5) => {
  if (typeof pdfSha256 !== 'string' || pdfSha256.length === 0) {
    throw new Error('PDF’ens SHA-256 mangler til stikprøveseedet.');
  }
  const partitions = samplePartitions(pageCount);
  return {
    pageCount,
    pdfSha256,
    sampleSize: validateSampleSize(sampleSize),
    relevantFromPdfPage: partitions[0].fromPdfPage,
    partitions: partitions.map(partition => ({
      ...partition,
      permutation: seededShuffle(partition.pdfPages, `${pdfSha256}|interval|${partition.interval}`),
      drawnCount: 0,
      expansionBatches: 0,
    })),
    rounds: [],
    drawnPdfPages: new Set(),
    characterCounts: new Map(),
    frontPagesDrawn: false,
  };
};

export const samplePlanFromPlanner = planner => ({
  version: 1,
  pdf_sha256: planner.pdfSha256,
  seed: planner.pdfSha256,
  page_count: planner.pageCount,
  sample_size: planner.sampleSize,
  initial_candidates_per_partition: initialCandidatesPerPartition,
  expansion_candidates_per_partition: expansionCandidatesPerPartition,
  satisfactory_character_count: satisfactoryCharacterCount,
  relevant_from_pdf_page: planner.relevantFromPdfPage,
  partitions: planner.partitions.map(partition => ({
    interval: partition.interval,
    from_pdf_page: partition.fromPdfPage,
    to_pdf_page: partition.toPdfPage,
  })),
  rounds: planner.rounds.map(round => ({
    round: round.round,
    reason: round.reason,
    pdf_pages: [...round.pdfPages],
    partitions: round.partitions.map(partition => ({
      interval: partition.interval,
      pdf_pages: [...partition.pdfPages],
    })),
  })),
  candidate_pdf_pages: [...planner.drawnPdfPages].sort((left, right) => left - right),
});

export const recordCharacterCounts = (planner, characterCounts) => {
  for (const [pdfPage, characterCount] of characterCounts) {
    planner.characterCounts.set(pdfPage, characterCount);
  }
};

const sortedPdfPages = pdfPages => [...pdfPages].sort((left, right) => left - right);

const partitionHasSatisfactoryPage = (planner, partition) => partition.pdfPages.some(pdfPage => planner.drawnPdfPages.has(pdfPage) === true
  && (planner.characterCounts.get(pdfPage) ?? 0) >= satisfactoryCharacterCount);

const hasUndrawnPdfPages = partition => partition.drawnCount < partition.permutation.length;

const plannerEntries = planner => [...planner.drawnPdfPages].map(pdfPage => ({
  pdfPage,
  characterCount: planner.characterCounts.get(pdfPage) ?? 0,
}));

const drawForPartition = (planner, partition, count) => {
  const raw = partition.permutation.slice(partition.drawnCount, partition.drawnCount + count);
  partition.drawnCount += raw.length;
  return {
    partition,
    interval: partition.interval,
    pdfPages: sortedPdfPages(raw.filter(pdfPage => planner.drawnPdfPages.has(pdfPage) === false)),
  };
};

export const nextSampleBatch = planner => {
  const recordBatch = batch => {
    for (const pdfPage of batch.pdfPages) planner.drawnPdfPages.add(pdfPage);
    planner.rounds.push(batch);
    return batch;
  };
  const makeBatch = (reason, draws) => {
    const included = draws.filter(draw => draw.pdfPages.length > 0);
    if (included.length === 0) return null;
    for (const draw of included) {
      if (reason !== 'initial_sample') draw.partition.expansionBatches += 1;
    }
    return recordBatch({
      round: planner.rounds.length + 1,
      reason,
      partitions: included.map(draw => ({ interval: draw.interval, pdfPages: draw.pdfPages })),
      pdfPages: sortedPdfPages(included.flatMap(draw => draw.pdfPages)),
    });
  };
  if (planner.rounds.length === 0) {
    return makeBatch(
      'initial_sample',
      planner.partitions.map(partition => drawForPartition(planner, partition, initialCandidatesPerPartition)),
    );
  }
  const deficient = planner.partitions.filter(partition => partitionHasSatisfactoryPage(planner, partition) === false);
  const firstExpansion = deficient.filter(partition => partition.expansionBatches === 0
    && hasUndrawnPdfPages(partition) === true);
  if (firstExpansion.length > 0) {
    const batch = makeBatch(
      'missing_text_pages',
      firstExpansion.map(partition => drawForPartition(planner, partition, expansionCandidatesPerPartition)),
    );
    if (batch != null) return batch;
  }
  if (selectEntries(plannerEntries(planner), planner.partitions, planner.sampleSize).length < planner.sampleSize) {
    const deficientWithUndrawn = deficient.filter(hasUndrawnPdfPages);
    const tierPartitions = deficientWithUndrawn.length > 0
      ? deficientWithUndrawn
      : planner.partitions.filter(hasUndrawnPdfPages);
    const batch = makeBatch(
      'missing_text_pages',
      tierPartitions.map(partition => drawForPartition(planner, partition, expansionCandidatesPerPartition)),
    );
    if (batch != null) return batch;
    if (planner.relevantFromPdfPage > 1 && planner.frontPagesDrawn === false) {
      const pdfPages = [];
      for (let pdfPage = 1; pdfPage < planner.relevantFromPdfPage; pdfPage += 1) {
        if (planner.drawnPdfPages.has(pdfPage) === false) pdfPages.push(pdfPage);
      }
      if (pdfPages.length > 0) {
        planner.frontPagesDrawn = true;
        return recordBatch({
          round: planner.rounds.length + 1,
          reason: 'first_pages_needed_for_text_pages',
          partitions: [],
          pdfPages,
        });
      }
    }
  }
  return null;
};

const hasNextSampleBatch = planner => {
  if (planner.rounds.length === 0) return planner.partitions.some(hasUndrawnPdfPages);
  const deficient = planner.partitions.filter(partition => partitionHasSatisfactoryPage(planner, partition) === false);
  const hasFirstExpansion = deficient.some(partition => partition.expansionBatches === 0
    && hasUndrawnPdfPages(partition) === true);
  if (hasFirstExpansion === true) return true;
  if (selectEntries(plannerEntries(planner), planner.partitions, planner.sampleSize).length >= planner.sampleSize) {
    return false;
  }
  if (planner.partitions.some(hasUndrawnPdfPages)) return true;
  return planner.relevantFromPdfPage > 1 && planner.frontPagesDrawn === false;
};

const compareEntries = (left, right) => {
  const difference = right.characterCount - left.characterCount;
  return difference !== 0 ? difference : left.pdfPage - right.pdfPage;
};

const selectEntries = (entries, partitions, size) => {
  const eligible = entries.filter(entry => entry.characterCount > 0);
  const selected = [];
  const selectedPdfPages = new Set();
  const pickBest = candidates => {
    const remaining = candidates.filter(entry => selectedPdfPages.has(entry.pdfPage) === false);
    if (remaining.length === 0) return false;
    const winner = [...remaining].sort(compareEntries)[0];
    selected.push(winner);
    selectedPdfPages.add(winner.pdfPage);
    return true;
  };
  const inPartition = partition => entry => entry.pdfPage >= partition.fromPdfPage
    && entry.pdfPage <= partition.toPdfPage;
  for (const partition of partitions) pickBest(eligible.filter(inPartition(partition)));
  while (selected.length < size) {
    let progress = false;
    for (const partition of partitions) {
      if (selected.length >= size) break;
      if (pickBest(eligible.filter(inPartition(partition))) === true) progress = true;
    }
    if (progress === false) break;
  }
  while (selected.length < size) {
    if (pickBest(eligible) === false) break;
  }
  return selected.sort((left, right) => left.pdfPage - right.pdfPage);
};

export const isSamplePlannerComplete = planner => hasNextSampleBatch(planner) === false;

export const replaySamplePlan = (plan, characterCounts) => {
  const planner = createSamplePlanner(plan.page_count, plan.pdf_sha256, plan.sample_size);
  recordCharacterCounts(planner, characterCounts);
  while (isSamplePlannerComplete(planner) === false) {
    if (nextSampleBatch(planner) == null) break;
  }
  return samplePlanFromPlanner(planner);
};

export const selectSamplePages = (pages, size = 5, plan) => {
  validateSampleSize(size);
  if (plan == null) throw new Error('Stikprøveplanen mangler.');
  const candidatePdfPages = new Set(plan.candidate_pdf_pages ?? []);
  const entries = pages
    .filter(page => candidatePdfPages.has(page.pdf_page) === true && page.scout != null)
    .map(page => ({ pdfPage: page.pdf_page, characterCount: page.scout.character_count ?? 0 }));
  const partitions = (plan.partitions ?? []).map(partition => ({
    fromPdfPage: partition.from_pdf_page,
    toPdfPage: partition.to_pdf_page,
  }));
  const selected = selectEntries(entries, partitions, size);
  if (selected.length === 0) throw new Error('Ingen tekstsider fundet.');
  const byPdfPage = new Map(pages.map(page => [page.pdf_page, page]));
  return selected.map(entry => byPdfPage.get(entry.pdfPage));
};

export const samplePages = (pages, size = 5) => {
  validateSampleSize(size);
  const eligible = pages.filter(page => page.scout.character_count > 0);
  const skip = eligible.filter(page => page.pdf_page > 5).length >= size ? 5 : 0;
  const sample = selectDensePages(eligible, size, skip);
  if (sample.selected.length === 0) throw new Error('Ingen tekstsider fundet.');
  const byPdfPage = new Map(pages.map(page => [page.pdf_page, page]));
  return sample.selected.map(record => byPdfPage.get(record.pdf_page));
};

const imageFile = (root, page) => path.join(root, page.variants.original.path);
const textFile = (directory, page) => path.join(directory, `${page.page_id}.txt`);

const recognize = (root, pages, model, directory) => {
  fs.mkdirSync(directory, { recursive: true });
  if (model.engine === 'kraken') {
    // Limit command length while sharing model initialization across pages.
    const batchSize = 32;
    for (let start = 0; start < pages.length; start += batchSize) {
      const batch = pages.slice(start, start + batchSize);
      const pairs = batch.flatMap(page => {
        const output = textFile(directory, page);
        fs.rmSync(output, { force: true });
        return ['-i', imageFile(root, page), output];
      });
      runCommand('kraken', [...pairs, 'binarize', 'segment', '-x', 'ocr', '-m', model.filename]);
      for (const page of batch) fs.accessSync(textFile(directory, page));
    }
    return;
  }
  for (const page of pages) {
    const image = imageFile(root, page);
    const output = textFile(directory, page);
    const result = runCommand('tesseract', [image, 'stdout', '-l', model.language, '--psm', String(model.psm)]);
    fs.writeFileSync(output, result.stdout);
  }
};

export const score = (references, readings) => {
  if (references.length === 0 || readings.length !== references.length) throw new Error('Ufuldstændig stikprøve.');
  let errors = 0;
  let characters = 0;
  for (const [index, reference] of references.entries()) {
    const expected = exactNormalize(reference);
    if (expected.trim().length === 0) throw new Error('Tom referencetekst.');
    characters += [...expected].length;
    errors += levenshtein(exactNormalize(readings[index]), expected);
  }
  return { errors, characters, cer: errors / characters };
};

const pageIdForPdfPage = pdfPage => `page-${String(pdfPage).padStart(4, '0')}`;

const loadSamplePlan = (root, pdfHash, bundle, pages) => {
  const filename = path.join(root, samplePlanName);
  if (fs.existsSync(filename) === false) return null;
  const plan = readJson(filename);
  if (plan.pdf_sha256 !== pdfHash || plan.page_count !== bundle.page_count) {
    throw new Error('Stikprøveplanen stemmer ikke med PDF eller sideantal.');
  }
  const byPdfPage = new Map(pages.map(page => [page.pdf_page, page]));
  const characterCounts = new Map();
  for (const pdfPage of plan.candidate_pdf_pages ?? []) {
    const page = byPdfPage.get(pdfPage);
    if (page == null || page.scout == null || Number.isInteger(page.scout.character_count) === false) {
      throw new Error(`Stikprøvesiden ${pdfPage} mangler spejder-OCR.`);
    }
    characterCounts.set(pdfPage, page.scout.character_count);
  }
  const expected = replaySamplePlan(plan, characterCounts);
  if (isDeepStrictEqual(expected, plan) === false) {
    throw new Error('Stikprøveplanen er ugyldig eller stemmer ikke med PDF’ens SHA-256 og sideantallet.');
  }
  return plan;
};

const loadPages = (pdf, root) => {
  const bundle = readJson(path.join(root, 'bundle.json'));
  if (bundle.source.kind !== 'file' || sha256File(pdf) !== bundle.source.sha256 || bundle.dpi !== 300) {
    throw new Error('PDF eller opløsning afviger fra det forberedte grundlag.');
  }
  const pages = readJsonLines(path.join(root, 'pages.jsonl'));
  if (pages.length > bundle.page_count) throw new Error('Ufuldstændigt sideinventar.');
  const seenPdfPages = new Set();
  for (const page of pages) {
    if (Number.isInteger(page.pdf_page) === false || page.pdf_page < 1 || page.pdf_page > bundle.page_count
      || seenPdfPages.has(page.pdf_page) === true) {
      throw new Error(`Ugyldigt eller duplikeret sidetal ${page.pdf_page} i sideinventaret.`);
    }
    seenPdfPages.add(page.pdf_page);
    if (page.page_id !== pageIdForPdfPage(page.pdf_page)
      || sha256File(imageFile(root, page)) !== page.variants.original.sha256) {
      throw new Error(`Ændret side ${page.pdf_page}`);
    }
  }
  const sortedPages = [...pages].sort((left, right) => left.pdf_page - right.pdf_page);
  const plan = loadSamplePlan(root, bundle.source.sha256, bundle, sortedPages);
  return { pages: sortedPages, pdfHash: bundle.source.sha256, bundle, plan };
};

const candidatePagesSha256 = (root, pages, plan) => {
  if (plan == null) return sha256File(path.join(root, 'pages.jsonl'));
  const candidatePdfPages = new Set(plan.candidate_pdf_pages ?? []);
  const text = pages
    .filter(page => candidatePdfPages.has(page.pdf_page) === true)
    .map(page => JSON.stringify(page))
    .join('\n');
  return sha256Text(text.length > 0 ? `${text}\n` : '');
};

const sampleSelection = (root, pages, plan) => plan == null
  ? samplePages(pages, configuration(root).sample_size)
  : selectSamplePages(pages, configuration(root).sample_size, plan);

const writePagesFile = (root, pages) => {
  const sortedPages = [...pages].sort((left, right) => left.pdf_page - right.pdf_page);
  fs.writeFileSync(
    path.join(root, 'pages.jsonl'),
    sortedPages.length > 0 ? `${sortedPages.map(page => JSON.stringify(page)).join('\n')}\n` : '',
  );
  return sortedPages;
};

const readText = file => fs.readFileSync(file, 'utf8');

const buildReport = (root, sample, pdfHash, models, pagesSha256, run = false) => {
  const referenceFiles = sample.map(page => textFile(path.join(root, 'truth'), page));
  const references = referenceFiles.map(readText);
  if (references.some(value => value.trim().length === 0)) throw new Error('Tom referencetekst.');
  const results = models.map((model, index) => {
    const directory = path.join(root, 'benchmark', String(index));
    if (run === true) recognize(root, sample, model, directory);
    const files = sample.map(page => textFile(directory, page));
    return { model, ...score(references, files.map(readText)), output_sha256: files.map(sha256File) };
  });
  const minimum = Math.min(...results.map(result => result.errors));
  const winners = results.filter(result => result.errors === minimum);
  return {
    version: 1,
    pdf_sha256: pdfHash,
    pages_sha256: pagesSha256,
    sample: sample.map((page, index) => ({
      pdf_page: page.pdf_page,
      image_sha256: page.variants.original.sha256,
      reference_sha256: sha256File(referenceFiles[index]),
    })),
    results,
    selected: winners.length === 1 ? winners[0].model : null,
  };
};

export const verifySelection = (pdf, root) => {
  const report = readJson(path.join(root, reportName));
  const { pages, pdfHash, bundle, plan } = loadPages(pdf, root);
  const expected = buildReport(
    root,
    sampleSelection(root, pages, plan),
    pdfHash,
    candidates(root),
    candidatePagesSha256(root, pages, plan),
  );
  if (expected.selected == null || isDeepStrictEqual(report, expected) === false) {
    throw new Error('OCR-rapporten er ugyldig eller mangler en entydig vinder.');
  }
  return { pages, selected: expected.selected, bundle, plan };
};

const sourceFileRecord = (root, page) => ({
  file: page.source_file ?? path.join(root, page.variants.original.path),
  sha256: page.source_sha256 ?? page.variants.original.sha256,
});

const prepareSample = async (pdf, root) => {
  const pdfHash = sha256File(pdf);
  const pageCount = pdfPageCount(pdf);
  const planner = createSamplePlanner(pageCount, pdfHash, configuration(root).sample_size ?? 5);
  const { languages } = tesseractInventory();
  const extra = configuration(root).tesseract ?? [];
  const scout = [...new Set(['dan', frakturLanguage(languages), 'frk', ...extra])].filter(name => languages.has(name)).join('+');
  if (scout.length === 0) throw new Error('Mangler Tesseract-model til sideudvælgelse.');
  let pages = [];
  let bundle = null;
  while (isSamplePlannerComplete(planner) === false) {
    const batch = nextSampleBatch(planner);
    if (batch == null) break;
    const prepared = await preparePages(pdf, root, batch.pdfPages, { recognition: false });
    const characterCounts = new Map();
    for (const page of prepared.pages) {
      page.scout = scoutPage(imageFile(root, page), path.join(root, 'scout', `${page.page_id}.tsv`), scout);
      characterCounts.set(page.pdf_page, page.scout.character_count);
      pages.push(page);
    }
    recordCharacterCounts(planner, characterCounts);
    pages = [...pages].sort((left, right) => left.pdf_page - right.pdf_page);
    if (bundle == null) bundle = createBundleRecord(prepared.source, pageCount, pages.length, 300, true);
    bundle.prepared_page_count = pages.length;
    writePagesFile(root, pages);
    writeJson(path.join(root, samplePlanName), samplePlanFromPlanner(planner));
    writeJson(path.join(root, 'bundle.json'), bundle);
  }
  if (bundle != null) {
    bundle.source.files = pages.map(page => sourceFileRecord(root, page));
    writeJson(path.join(root, 'bundle.json'), bundle);
  }
  fs.mkdirSync(path.join(root, 'truth'), { recursive: true });
  return { pages, bundle, plan: samplePlanFromPlanner(planner) };
};

const ensureAllPagesPrepared = async (pdf, root, pages, bundle) => {
  const preparedPdfPages = new Set(pages.map(page => page.pdf_page));
  const missingPdfPages = [];
  for (let pdfPage = 1; pdfPage <= bundle.page_count; pdfPage += 1) {
    if (preparedPdfPages.has(pdfPage) === false) missingPdfPages.push(pdfPage);
  }
  if (missingPdfPages.length === 0) return pages;
  const prepared = await preparePages(pdf, root, missingPdfPages, { recognition: false });
  const mergedPages = writePagesFile(root, [...pages, ...prepared.pages]);
  writeJson(path.join(root, 'bundle.json'), {
    ...bundle,
    prepared_page_count: mergedPages.length,
    source: {
      ...bundle.source,
      files: mergedPages.map(page => sourceFileRecord(root, page)),
    },
  });
  return mergedPages;
};

export const main = async args => {
  const [command, source, directory] = args;
  if (args.length !== 3 || ['prepare', 'sample', 'select', 'verify', 'recognize'].includes(command) === false) {
    throw new Error('Brug tools/select-ocr-model prepare|sample|select|verify|recognize SOURCE.pdf SCRATCH');
  }
  const pdf = path.resolve(source);
  if (command === 'prepare') fs.mkdirSync(directory, { recursive: true });
  const root = fs.realpathSync(directory);
  if (command === 'prepare') {
    if (fs.statSync(pdf).isFile() === false) throw new Error('Vælg en PDF.');
    await prepareSample(pdf, root);
  }
  if (command === 'prepare' || command === 'sample') {
    const { pages, plan } = loadPages(pdf, root);
    for (const page of sampleSelection(root, pages, plan)) console.log(imageFile(root, page));
    console.log(candidates(root));
    return;
  }
  if (command === 'select') {
    const { pages, pdfHash, plan } = loadPages(pdf, root);
    fs.rmSync(path.join(root, reportName), { force: true });
    const report = buildReport(
      root,
      sampleSelection(root, pages, plan),
      pdfHash,
      candidates(root),
      candidatePagesSha256(root, pages, plan),
      true,
    );
    writeJson(path.join(root, reportName), report);
    if (report.selected == null) throw new Error('Delt førsteplads. Udvid stikprøven.');
    console.log(report.selected);
    return;
  }
  const { pages, selected, bundle } = verifySelection(pdf, root);
  if (command === 'recognize') {
    const allPages = await ensureAllPagesPrepared(pdf, root, pages, bundle);
    recognize(root, allPages, selected, path.join(root, 'primary'));
  }
  console.log(selected);
};
