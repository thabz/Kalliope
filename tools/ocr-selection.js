import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import {
  commandVersion, exactNormalize, frakturLanguage,
  levenshtein, prepareBundle, readJson, readJsonLines, runCommand, scoutPage,
  selectDensePages, sha256File, writeJson,
} from '../.agents/skills/prepare-fraktur-ocr/scripts/fraktur-ocr.js';

export const reportName = 'ocr-selection.json';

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

export const samplePages = (pages, size = 5) => {
  if (Number.isInteger(size) === false || size < 5) throw new Error('sample_size skal være mindst 5.');
  const eligible = pages.filter(page => page.scout.character_count > 0);
  const skip = eligible.filter(page => page.pdf_page > 5).length >= size ? 5 : 0;
  const sample = selectDensePages(eligible, size, skip);
  if (sample.selected.length === 0) throw new Error('Ingen tekstsider fundet.');
  return sample.selected.map(record => pages[record.pdf_page - 1]);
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

const loadPages = (pdf, root) => {
  const bundle = readJson(path.join(root, 'bundle.json'));
  if (bundle.source.kind !== 'file' || sha256File(pdf) !== bundle.source.sha256 || bundle.dpi !== 300) {
    throw new Error('PDF eller opløsning afviger fra det forberedte grundlag.');
  }
  const pages = readJsonLines(path.join(root, 'pages.jsonl'));
  if (pages.length !== bundle.page_count) throw new Error('Ufuldstændigt sideinventar.');
  for (const [index, page] of pages.entries()) {
    const id = `page-${String(index + 1).padStart(4, '0')}`;
    if (page.page_id !== id || page.pdf_page !== index + 1 || sha256File(imageFile(root, page)) !== page.variants.original.sha256) {
      throw new Error(`Ændret side ${index + 1}`);
    }
  }
  return { pages, pdfHash: bundle.source.sha256 };
};

const readText = file => fs.readFileSync(file, 'utf8');

const buildReport = (root, sample, pdfHash, models, run = false) => {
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
    pages_sha256: sha256File(path.join(root, 'pages.jsonl')),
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
  const { pages, pdfHash } = loadPages(pdf, root);
  const expected = buildReport(root, samplePages(pages, configuration(root).sample_size), pdfHash, candidates(root));
  if (expected.selected == null || isDeepStrictEqual(report, expected) === false) {
    throw new Error('OCR-rapporten er ugyldig eller mangler en entydig vinder.');
  }
  return { pages, selected: expected.selected };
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
    const { pages } = await prepareBundle(pdf, root, { recognition: false });
    const { languages } = tesseractInventory();
    const extra = configuration(root).tesseract ?? [];
    const scout = [...new Set(['dan', frakturLanguage(languages), 'frk', ...extra])].filter(name => languages.has(name)).join('+');
    if (scout.length === 0) throw new Error('Mangler Tesseract-model til sideudvælgelse.');
    for (const page of pages) {
      page.scout = scoutPage(imageFile(root, page), path.join(root, 'scout', `${page.page_id}.tsv`), scout);
    }
    fs.writeFileSync(path.join(root, 'pages.jsonl'), pages.map(page => JSON.stringify(page)).join('\n') + '\n');
    fs.mkdirSync(path.join(root, 'truth'), { recursive: true });
  }
  if (command === 'prepare' || command === 'sample') {
    const { pages } = loadPages(pdf, root);
    for (const page of samplePages(pages, configuration(root).sample_size)) console.log(imageFile(root, page));
    console.log(candidates(root));
    return;
  }
  if (command === 'select') {
    const { pages, pdfHash } = loadPages(pdf, root);
    fs.rmSync(path.join(root, reportName), { force: true });
    const report = buildReport(root, samplePages(pages, configuration(root).sample_size), pdfHash, candidates(root), true);
    writeJson(path.join(root, reportName), report);
    if (report.selected == null) throw new Error('Delt førsteplads. Udvid stikprøven.');
    console.log(report.selected);
    return;
  }
  const { pages, selected } = verifySelection(pdf, root);
  if (command === 'recognize') recognize(root, pages, selected, path.join(root, 'primary'));
  console.log(selected);
};
