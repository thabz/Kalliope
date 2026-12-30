import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import { inspectPdf, prepareImage } from './ocr-images.js';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import {
  commandVersion, exactNormalize, frakturLanguage,
  levenshtein, preparePageImage, readJson, readJsonLines, runCommand, scoutPage,
  sha256File, writeJson,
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

const minimumCharacters = 50;

export const samplePages = async (count, seed, scout, size = 5) => {
  if (Number.isInteger(size) === false || size < 5) throw new Error('sample_size skal være mindst 5.');
  const draws = [];
  const selected = [];
  const spare = [];
  const denseFirst = (a, b) => b.scout.character_count - a.scout.character_count;

  const draw = async pool => {
    const numbers = pool.splice(0, 5);
    draws.push(numbers);
    const usable = [];
    for (const number of numbers) {
      const page = await scout(number);
      if (page.scout.character_count >= minimumCharacters) usable.push(page);
    }
    return usable.sort(denseFirst);
  };

  // Randomize once per interval so retries never repeat a page.
  const body = Math.max(0, count - 5);
  const remaining = [];
  const parts = Math.min(size, body);
  for (let i = 0; i < parts; i += 1) {
    const start = Math.floor(i * body / parts);
    const end = Math.floor((i + 1) * body / parts);
    const pool = Array.from({ length: end - start }, (_, j) => start + j + 6)
      .map(number => ({ number, key: createHash('sha256').update(`${seed}:${number}`).digest('hex') }))
      .sort((a, b) => a.key.localeCompare(b.key))
      .map(entry => entry.number);
    while (pool.length > 0) {
      const usable = await draw(pool);
      if (usable.length > 0) {
        selected.push(usable.shift());
        spare.push(...usable);
        break;
      }
    }
    remaining.push(...pool);
  }

  for (const pool of [remaining, Array.from({ length: Math.min(count, 5) }, (_, i) => i + 1)]) {
    while (selected.length + spare.length < size && pool.length > 0) spare.push(...await draw(pool));
    selected.push(...spare.sort(denseFirst).splice(0, size - selected.length));
  }
  if (selected.length === 0) throw new Error('Ingen tekstsider fundet.');
  return { draws, selected: selected.sort((a, b) => a.pdf_page - b.pdf_page) };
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
  const byNumber = new Map(pages.map(page => [page.pdf_page, page]));
  const numbers = bundle.draws.flat();
  if (numbers.length !== pages.length || new Set(numbers).size !== pages.length) throw new Error('Ufuldstændigt sideinventar.');
  for (const number of numbers) {
    const page = byNumber.get(number);
    const id = `page-${String(number).padStart(4, '0')}`;
    if (number < 1 || number > bundle.page_count || page?.page_id !== id || (page.dpi ?? 300) !== 300 || (page.method ?? 'render') !== 'render' || sha256File(imageFile(root, page)) !== page.variants.original.sha256) {
      throw new Error(`Ændret side ${number}`);
    }
  }
  if (bundle.sample_size !== (configuration(root).sample_size ?? 5)) throw new Error('Kør sample efter ændret sample_size.');
  const sample = bundle.selected.map(n => byNumber.get(n));
  if (sample.length === 0 || sample.length > bundle.sample_size || new Set(sample).size !== sample.length
    || sample.some(page => page == null || page.scout.character_count < minimumCharacters)) {
    throw new Error('Ugyldig stikprøve.');
  }
  return { pages: byNumber, count: bundle.page_count, sample, pdfHash: bundle.source.sha256 };
};

const readText = file => fs.readFileSync(file, 'utf8');

// Only compare complete runs. An exact tie between models still requires a larger sample.
export const chooseImages = (render, native) => {
  const best = Math.min(...[...render, ...(native ?? [])].map(result => result.errors));
  const winners = render.filter((result, i) => result.errors === best || native?.[i].errors === best);
  const policy = native?.some(result => result.errors === best) ? 'native' : 'render';
  return { policy, results: policy === 'native' ? native : render, selected: winners.length === 1 ? winners[0].model : null };
};

const imageRecord = page => ({
  pdf_page: page.pdf_page, method: page.method ?? 'render', dpi: page.dpi ?? 300,
  image_sha256: page.variants.original.sha256,
});

const buildReport = (root, sample, pdfHash, models, run = false) => {
  const referenceFiles = sample.map(page => textFile(path.join(root, 'truth'), page));
  const references = referenceFiles.map(readText);
  if (references.some(value => value.trim().length === 0)) throw new Error('Tom referencetekst.');
  const nativeFile = path.join(root, 'native.json');
  const native = readJson(nativeFile);
  if (native.length !== sample.length) throw new Error('Afvigende billedstikprøve.');
  const mixed = sample.map((page, i) => {
    const scan = native[i];
    if (scan === null) return page;
    if (scan.pdf_page !== page.pdf_page || scan.page_id !== page.page_id
      || !['jpg', 'jp2'].includes(scan.method) || !Number.isInteger(scan.dpi) || scan.dpi < 1
      || sha256File(imageFile(root, scan)) !== scan.variants.original.sha256) {
      throw new Error('Ændret direkte udtræk.');
    }
    return scan;
  });
  const benchmark = (pages, method) => models.map((model, index) => {
    const directory = path.join(root, 'benchmark', method, String(index));
    if (run) recognize(root, pages, model, directory);
    const files = pages.map(page => textFile(directory, page));
    return { model, ...score(references, files.map(readText)), output_sha256: files.map(sha256File) };
  });
  const render = benchmark(sample, 'render');
  const direct = native.some(Boolean) ? benchmark(mixed, 'native') : null;
  const choice = chooseImages(render, direct);
  const chosen = choice.policy === 'native' ? mixed : sample;
  return {
    version: 3,
    native_sha256: sha256File(nativeFile),
    comparison: { render, native: direct, images: mixed.map(imageRecord) },
    bundle_sha256: sha256File(path.join(root, 'bundle.json')),
    pdf_sha256: pdfHash,
    pages_sha256: sha256File(path.join(root, 'pages.jsonl')),
    sample: chosen.map((page, index) => ({
      ...imageRecord(page), reference_sha256: sha256File(referenceFiles[index]),
    })),
    ...choice,
  };
};

export const verifySelection = (pdf, root) => {
  const report = readJson(path.join(root, reportName));
  const { pages, count, sample, pdfHash } = loadPages(pdf, root);
  const expected = buildReport(root, sample, pdfHash, candidates(root));
  if (expected.selected == null || isDeepStrictEqual(report, expected) === false) {
    throw new Error('OCR-rapporten er ugyldig eller mangler en entydig vinder.');
  }
  if (expected.policy === 'native') {
    // Reuse the exact benchmark files, including rendered fallbacks.
    const native = readJson(path.join(root, 'native.json'));
    pages.clear();
    sample.forEach((page, i) => pages.set(page.pdf_page, native[i] ?? page));
  }
  return { pages, count, selected: expected.selected, policy: expected.policy };
};

// Preserve earlier OCR for inspection, but never expose it as the current run.
const retirePrimary = root => {
  const primary = path.join(root, 'primary');
  if (fs.existsSync(primary)) {
    const backup = fs.mkdtempSync(path.join(root, 'previous-'));
    fs.renameSync(primary, path.join(backup, 'primary'));
    const manifest = path.join(root, 'primary-images.json');
    if (fs.existsSync(manifest)) fs.renameSync(manifest, path.join(backup, 'primary-images.json'));
  }
};

export const main = async args => {
  const [command, source, directory] = args;
  if (args.length !== 3 || ['prepare', 'sample', 'select', 'verify', 'recognize'].includes(command) === false) {
    throw new Error('Brug tools/select-ocr-model prepare|sample|select|verify|recognize SOURCE.pdf SCRATCH');
  }
  const pdf = path.resolve(source);
  if (command === 'prepare') fs.mkdirSync(directory, { recursive: true });
  const root = fs.realpathSync(directory);
  if (command === 'prepare' || command === 'sample') {
    const manifest = path.join(root, 'bundle.json');
    if (command === 'prepare' && fs.existsSync(manifest)) throw new Error('Vælg en ny arbejdsmappe.');
    const seed = sha256File(pdf);
    if (command === 'sample' && readJson(manifest).source.sha256 !== seed) throw new Error('Ændret PDF.');
    if (command === 'sample') {
      retirePrimary(root);
      fs.rmSync(path.join(root, reportName), { force: true });
    }
    const info = runCommand('pdfinfo', [pdf]).stdout;
    const count = Number(/^Pages:\s+(\d+)/mu.exec(info)?.[1]);
    if (Number.isInteger(count) === false || count < 1) throw new Error('Mangler PDF-sidetal.');
    const size = configuration(root).sample_size ?? 5;
    const { languages } = tesseractInventory();
    const extra = configuration(root).tesseract ?? [];
    const scout = [...new Set(['dan', frakturLanguage(languages), 'frk', ...extra])].filter(name => languages.has(name)).join('+');
    if (scout.length === 0) throw new Error('Mangler Tesseract-model til sideudvælgelse.');
    const pages = [];
    const { draws, selected: sample } = await samplePages(count, seed, async number => {
      const page = await prepareImage(pdf, root, number);
      page.scout = scoutPage(imageFile(root, page), path.join(root, 'scout', `${page.page_id}.tsv`), scout);
      pages.push(page);
      return page;
    }, size);
    fs.writeFileSync(path.join(root, 'pages.jsonl'), pages.map(page => JSON.stringify(page)).join('\n') + '\n');
    writeJson(manifest, {
      source: { kind: 'file', sha256: seed }, dpi: 300, page_count: count,
      sample_size: size, draws, selected: sample.map(page => page.pdf_page),
    });
    fs.mkdirSync(path.join(root, 'truth'), { recursive: true });
    for (const page of sample) console.log(imageFile(root, page));
    console.log(candidates(root));
    return;
  }
  if (command === 'select') {
    const { sample, pdfHash } = loadPages(pdf, root);
    retirePrimary(root);
    fs.rmSync(path.join(root, reportName), { force: true });
    const inspect = inspectPdf(pdf);
    const scans = [];
    for (const page of sample) {
      const scan = await prepareImage(pdf, root, page.pdf_page, inspect, page);
      scans.push(scan === page ? null : scan);
    }
    writeJson(path.join(root, 'native.json'), scans);
    const report = buildReport(root, sample, pdfHash, candidates(root), true);
    writeJson(path.join(root, reportName), report);
    if (report.selected == null) throw new Error('Delt førsteplads. Udvid stikprøven.');
    console.log(report.selected);
    return;
  }
  const { pages, count, selected, policy } = verifySelection(pdf, root);
  if (command === 'recognize') {
    retirePrimary(root);
    const inspect = policy === 'native' ? inspectPdf(pdf) : null;
    const all = [];
    for (let n = 1; n <= count; n += 1) all.push(pages.get(n) ?? await prepareImage(pdf, root, n, inspect));
    recognize(root, all, selected, path.join(root, 'primary'));
    writeJson(path.join(root, 'primary-images.json'), all.map(page => ({
      ...imageRecord(page), path: page.variants.original.path,
    })));
  }
};
