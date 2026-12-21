import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';
import {
  createSamplePlanner, discoverModels, nextSampleBatch,
  recordCharacterCounts, replaySamplePlan, samplePages, samplePlanFromPlanner,
  samplePartitions, score, selectSamplePages,
} from '../tools/ocr-selection.js';
import { sha256File } from '../.agents/skills/prepare-fraktur-ocr/scripts/fraktur-ocr.js';

describe('OCR model selection', () => {
  let root;
  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'ocr-selection-'));
  });
  afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

  it('extends the installed profile and deduplicates Kraken weights by content', () => {
    fs.writeFileSync(path.join(root, 'a.mlmodel'), 'a');
    fs.writeFileSync(path.join(root, 'b.mlmodel'), 'a');
    fs.writeFileSync(path.join(root, 'c.safetensors'), 'c');
    fs.writeFileSync(path.join(root, 'segment.mlmodel'), 'd');
    const models = discoverModels(new Set(['dan', 'dan_old', 'swe', 'script/Fraktur', 'osd']), [root], { tesseract: ['swe'] });
    expect(models.filter(model => model.engine === 'kraken')).toHaveLength(2);
    expect(models.filter(model => model.engine === 'tesseract').map(model => model.language))
      .toEqual(['dan', 'dan_old', 'script/Fraktur', 'swe']);
    expect(() => discoverModels(new Set(['dan']), [])).toThrow(/mindst to/u);
    expect(() => discoverModels(new Set(), [], { tesseract: ['missing'] })).toThrow(/missing/u);
  });

  it('uses the available text pages in short PDFs and supports larger samples', () => {
    const pages = Array.from({ length: 20 }, (_, index) => ({
      pdf_page: index + 1, scout: { character_count: index },
    }));
    expect(samplePages(pages.slice(0, 4))).toEqual(pages.slice(1, 4));
    expect(samplePages(pages).map(page => page.pdf_page)).toEqual([8, 11, 14, 17, 20]);
    expect(samplePages(pages, 8)).toHaveLength(8);
    expect(() => samplePages(pages, 1)).toThrow();
    expect(() => samplePages(pages.slice(0, 1))).toThrow();
  });

  it('draws five seeded pages from each fifth deterministically before any rendering decision', () => {
    const pdfSha256 = 'a'.repeat(64);
    expect(samplePartitions(546).map(partition => [partition.fromPdfPage, partition.toPdfPage]))
      .toEqual([[6, 113], [114, 221], [222, 329], [330, 437], [438, 546]]);
    const planner = createSamplePlanner(546, pdfSha256);
    const batch = nextSampleBatch(planner);
    expect(batch.reason).toBe('initial_sample');
    expect(batch.pdfPages).toHaveLength(25);
    expect(new Set(batch.pdfPages).size).toBe(25);
    expect(batch.pdfPages.every(pdfPage => pdfPage > 5)).toBe(true);
    for (const partition of planner.partitions) {
      const drawn = batch.pdfPages.filter(pdfPage => pdfPage >= partition.fromPdfPage && pdfPage <= partition.toPdfPage);
      expect(drawn).toHaveLength(5);
    }
    const repeated = createSamplePlanner(546, pdfSha256);
    expect(nextSampleBatch(repeated).pdfPages).toEqual(batch.pdfPages);
    const otherPdf = createSamplePlanner(546, 'b'.repeat(64));
    expect(nextSampleBatch(otherPdf).pdfPages).not.toEqual(batch.pdfPages);
  });

  it('uses every relevant page of a short book in the initial draw', () => {
    const planner = createSamplePlanner(30, 'a'.repeat(64));
    const batch = nextSampleBatch(planner);
    expect(batch.pdfPages).toEqual(Array.from({ length: 25 }, (_, index) => index + 6));
    recordCharacterCounts(planner, new Map(batch.pdfPages.map(pdfPage => [pdfPage, 600])));
    expect(nextSampleBatch(planner)).toBeNull();
    expect(samplePlanFromPlanner(planner).candidate_pdf_pages).toEqual(batch.pdfPages);
  });

  it('uses every page of a four-page book', () => {
    const planner = createSamplePlanner(4, 'a'.repeat(64));
    const batch = nextSampleBatch(planner);
    expect(batch.pdfPages).toEqual([1, 2, 3, 4]);
    recordCharacterCounts(planner, new Map(batch.pdfPages.map(pdfPage => [pdfPage, 600])));
    expect(nextSampleBatch(planner)).toBeNull();
    const plan = samplePlanFromPlanner(planner);
    expect(plan.page_count).toBe(4);
    expect(plan.relevant_from_pdf_page).toBe(1);
    expect(plan.candidate_pdf_pages).toEqual([1, 2, 3, 4]);
    const pages = batch.pdfPages.map(pdfPage => ({ pdf_page: pdfPage, scout: { character_count: 600 } }));
    expect(selectSamplePages(pages, 5, plan).map(page => page.pdf_page)).toEqual([1, 2, 3, 4]);
  });

  it('draws five more pages only for a group without a satisfactory text page', () => {
    const planner = createSamplePlanner(546, 'a'.repeat(64));
    const initial = nextSampleBatch(planner);
    const blankInterval = planner.partitions[2];
    recordCharacterCounts(planner, new Map(initial.pdfPages.map(pdfPage => [
      pdfPage,
      blankInterval.pdfPages.includes(pdfPage) ? 0 : 600,
    ])));
    const expansion = nextSampleBatch(planner);
    expect(expansion.reason).toBe('missing_text_pages');
    expect(expansion.partitions).toHaveLength(1);
    expect(expansion.partitions[0].interval).toBe(3);
    expect(expansion.pdfPages).toHaveLength(5);
    expect(expansion.pdfPages.every(pdfPage => blankInterval.pdfPages.includes(pdfPage))).toBe(true);
    expect(expansion.pdfPages.some(pdfPage => initial.pdfPages.includes(pdfPage))).toBe(false);
    recordCharacterCounts(planner, expansion.pdfPages.map(page => [page, 500]));
    expect(nextSampleBatch(planner)).toBeNull();
    expect(planner.drawnPdfPages.size).toBe(30);
  });

  it('keeps drawing only from the deficient group until its third draw succeeds', () => {
    const planner = createSamplePlanner(546, 'a'.repeat(64));
    for (let round = 1; round <= 3; round += 1) {
      const batch = nextSampleBatch(planner);
      if (round > 1) expect(batch.partitions.map(group => group.interval)).toEqual([3]);
      recordCharacterCounts(planner, batch.pdfPages.map(page => [
        page, round < 3 && planner.partitions[2].pdfPages.includes(page) ? 499 : 500,
      ]));
    }
    expect(nextSampleBatch(planner)).toBeNull();
    expect(planner.drawnPdfPages.size).toBe(35);
    const plan = samplePlanFromPlanner(planner);
    expect(replaySamplePlan(plan, planner.characterCounts)).toEqual(plan);
  });

  it('selects one reference from each of seven groups', () => {
    const planner = createSamplePlanner(546, 'a'.repeat(64), 7);
    const batch = nextSampleBatch(planner);
    expect(batch.pdfPages).toHaveLength(35);
    const pages = batch.pdfPages.map(page => ({ pdf_page: page, scout: { character_count: 600 } }));
    const selected = selectSamplePages(pages, 7, samplePlanFromPlanner(planner));
    expect(selected.map(page => page.pdf_page)).toEqual(batch.partitions.map(group => group.pdfPages[0]));
    expect(selected).toHaveLength(7);
  });

  it('falls back to the first five pages when the relevant interval has no text', () => {
    const planner = createSamplePlanner(20, 'a'.repeat(64));
    const initial = nextSampleBatch(planner);
    recordCharacterCounts(planner, new Map(initial.pdfPages.map(pdfPage => [pdfPage, 0])));
    const front = nextSampleBatch(planner);
    expect(front).toMatchObject({ reason: 'first_pages_needed_for_text_pages', pdfPages: [1, 2, 3, 4, 5], partitions: [] });
    recordCharacterCounts(planner, new Map(front.pdfPages.map(pdfPage => [pdfPage, 600])));
    expect(nextSampleBatch(planner)).toBeNull();
  });

  it('supplements a missing group from the other groups and replays the saved plan', () => {
    const partitions = [
      { from_pdf_page: 1, to_pdf_page: 10 }, { from_pdf_page: 11, to_pdf_page: 20 },
      { from_pdf_page: 21, to_pdf_page: 30 }, { from_pdf_page: 31, to_pdf_page: 40 },
      { from_pdf_page: 41, to_pdf_page: 50 },
    ];
    const counts = new Map([
      [5, 600], [6, 500], [15, 650], [25, 499], [35, 700], [45, 800],
    ]);
    const pages = Array.from({ length: 50 }, (_, index) => ({
      pdf_page: index + 1,
      scout: { character_count: counts.get(index + 1) ?? 0 },
    }));
    const plan = {
      candidate_pdf_pages: pages.map(page => page.pdf_page),
      partitions,
    };
    expect(selectSamplePages(pages, 5, plan).map(page => page.pdf_page)).toEqual([5, 6, 15, 35, 45]);
    expect(selectSamplePages(pages, 8, plan)).toHaveLength(5);

    const planner = createSamplePlanner(546, 'a'.repeat(64));
    const characterCounts = new Map();
    while (true) {
      const batch = nextSampleBatch(planner);
      if (batch == null) break;
      for (const pdfPage of batch.pdfPages) {
        const interval = planner.partitions.find(partition => pdfPage >= partition.fromPdfPage && pdfPage <= partition.toPdfPage);
        characterCounts.set(pdfPage, interval?.interval === 3 ? 0 : 600);
      }
      recordCharacterCounts(planner, characterCounts);
    }
    const savedPlan = samplePlanFromPlanner(planner);
    expect(planner.partitions[2].drawnCount).toBe(planner.partitions[2].pdfPages.length);
    expect(replaySamplePlan(savedPlan, characterCounts)).toEqual(savedPlan);
  });

  it('weights by reference length and compares NFC code points including punctuation', () => {
    expect(score(['å\r\n', 'a!🎶'], ['a\u030a', 'a🎶'])).toEqual({ characters: 4, errors: 1, cer: 0.25 });
    expect(() => score(['  '], ['a'])).toThrow();
    expect(() => score(['a'], [])).toThrow();
  });

  it('requires all references, rejects ties and verifies the PDF and report before recognition', () => {
    const file = name => path.join(root, name);
    const write = (name, value) => fs.writeFileSync(file(name), value);
    const json = (name, data) => write(name, JSON.stringify(data));
    const pdf = file('book.pdf');
    write('book.pdf', 'book');
    write('image.png', 'image');
    write('dan.traineddata', 'dan');
    write('frk.traineddata', 'frk');
    write('tesseract', `#!/bin/sh
case "$1" in
  --list-langs) echo 'List of available languages in "${root}" (2):'; echo dan; echo frk ;;
  --version) echo test ;;
  *) echo "$4" ;;
esac`);
    fs.chmodSync(file('tesseract'), 0o755);
    json('bundle.json', { source: { kind: 'file', sha256: sha256File(pdf) }, dpi: 300, page_count: 1 });
    json('pages.jsonl', {
      pdf_page: 1, page_id: 'page-0001', scout: { character_count: 3 },
      variants: { original: { path: 'image.png', sha256: sha256File(file('image.png')) } },
    });
    const run = command => spawnSync(process.execPath, ['tools/select-ocr-model', command, pdf, root], {
      encoding: 'utf8', env: { ...process.env, PATH: root + path.delimiter + process.env.PATH, HOME: root, XDG_DATA_HOME: root },
    });
    fs.mkdirSync(file('truth'));
    expect(run('select').status).toBe(1);
    write('truth/page-0001.txt', 'xyz');
    expect(run('select').stderr).toMatch(/Delt førsteplads/u);
    expect(run('recognize').status).toBe(1);
    write('truth/page-0001.txt', 'frk');
    expect(run('select').status).toBe(0);
    expect(run('recognize').status).toBe(0);
    expect(fs.readFileSync(file('primary/page-0001.txt'), 'utf8')).toBe('frk\n');
    const report = JSON.parse(fs.readFileSync(file('ocr-selection.json'), 'utf8'));
    json('ocr-selection.json', { ...report, selected: report.results[0].model });
    expect(run('recognize').status).toBe(1);
    json('ocr-selection.json', report);
    write('truth/page-0001.txt', 'dan');
    expect(run('verify').status).toBe(1);
    write('truth/page-0001.txt', 'frk');
    write('book.pdf', 'different');
    expect(run('verify').stderr).toMatch(/PDF/u);
  }, 30000);

  it('renders and scouts at most 25 pages before model selection in a text-heavy book', async () => {
    const file = name => path.join(root, name);
    const write = (name, value) => fs.writeFileSync(file(name), value);
    const svg = Buffer.from(`<svg width="250" height="230" xmlns="http://www.w3.org/2000/svg">
      <rect width="250" height="230" fill="#000" fill-opacity="0.75"/>
      <rect x="10" y="10" width="230" height="210" fill="#eee8d8"/>
      <rect x="35" y="35" width="180" height="4" fill="#111"/>
    </svg>`);
    await sharp(svg).png().toFile(file('template.png'));
    write('book.pdf', 'fp-cover');
    write('dan.traineddata', 'dan');
    write('frk.traineddata', 'frk');
    fs.mkdirSync(file('script'));
    write('script/Fraktur.traineddata', 'fraktur');
    write('pdfinfo', '#!/bin/sh\necho "Pages: 246"\n');
    write('pdftoppm', `#!/bin/sh
case "$1" in -v|--version) echo "pdftoppm version test"; exit 0 ;; esac
from=1
to=1
prefix=""
takes_value=""
for arg in "$@"; do
  if [ "$takes_value" = "from" ]; then from=$arg; takes_value=""; continue; fi
  if [ "$takes_value" = "to" ]; then to=$arg; takes_value=""; continue; fi
  if [ "$takes_value" = "skip" ]; then takes_value=""; continue; fi
  case "$arg" in
    -f) takes_value="from" ;;
    -l) takes_value="to" ;;
    -r) takes_value="skip" ;;
    -*) ;;
    *) prefix=$arg ;;
  esac
done
i=$from
while [ $i -le $to ]; do cp "${root}/template.png" "\${prefix}-\${i}.png"; i=$((i+1)); done
`);
    write('tesseract', `#!/bin/sh
dir=$(dirname "$0")
printf '%s\\n' "$*" >> "$dir/calls.log"
case "$*" in
  *--list-langs*)
    printf 'List of available languages in "%s" (4):\\n' "$dir"
    printf 'dan\\nfrk\\nosd\\nscript/Fraktur\\n'
    ;;
  *--version*) echo test ;;
  *"--psm 0"*) printf 'Orientation confidence: 0\\nRotate: 0\\n' ;;
  *tsv*)
    words=200
    printf 'level\\tpage_num\\tblock_num\\tpar_num\\tline_num\\tword_num\\tleft\\ttop\\twidth\\theight\\tconf\\ttext\\n'
    i=1
    while [ $i -le $words ]; do printf '5\\t1\\t1\\t1\\t1\\t%s\\t0\\t0\\t10\\t10\\t90\\tord\\n' "$i"; i=$((i+1)); done
    ;;
  *) echo recognized ;;
esac
`);
    for (const tool of ['pdfinfo', 'pdftoppm', 'tesseract']) fs.chmodSync(file(tool), 0o755);
    const result = spawnSync(process.execPath, ['tools/select-ocr-model', 'prepare', file('book.pdf'), root], {
      encoding: 'utf8',
      env: { ...process.env, PATH: root + path.delimiter + process.env.PATH, HOME: root, XDG_DATA_HOME: root },
    });
    if (result.status !== 0) throw new Error(`prepare fejlede:\n${result.stderr}\n${result.stdout}`);
    const plan = JSON.parse(fs.readFileSync(file('sample-plan.json'), 'utf8'));
    const pages = fs.readFileSync(file('pages.jsonl'), 'utf8').trim().split('\n').map(line => JSON.parse(line));
    const bundle = JSON.parse(fs.readFileSync(file('bundle.json'), 'utf8'));
    expect(plan).toMatchObject({
      page_count: 246,
      relevant_from_pdf_page: 6,
      initial_candidates_per_partition: 5,
      expansion_candidates_per_partition: 5,
      satisfactory_character_count: 500,
    });
    expect(plan.pdf_sha256).toBe(sha256File(file('book.pdf')));
    expect(plan.seed).toBe(plan.pdf_sha256);
    expect(plan.candidate_pdf_pages).toHaveLength(25);
    expect(plan.candidate_pdf_pages.length).toBeLessThanOrEqual(100);
    expect(new Set(plan.candidate_pdf_pages).size).toBe(25);
    expect(plan.rounds).toHaveLength(1);
    expect(plan.rounds[0].reason).toBe('initial_sample');
    expect(plan.rounds[0].partitions.map(partition => partition.pdf_pages.length)).toEqual([5, 5, 5, 5, 5]);
    for (const partition of plan.partitions) {
      const drawn = plan.candidate_pdf_pages.filter(pdfPage => pdfPage >= partition.from_pdf_page && pdfPage <= partition.to_pdf_page);
      expect(drawn).toHaveLength(5);
    }
    expect(pages).toHaveLength(25);
    expect(bundle.page_count).toBe(246);
    expect(bundle.prepared_page_count).toBe(25);
    expect(fs.readdirSync(file('images/original'))).toHaveLength(25);
    const calls = fs.readFileSync(file('calls.log'), 'utf8').trim().split('\n');
    expect(calls.filter(line => line.includes('tsv'))).toHaveLength(25);
    const printed = result.stdout.split('\n').slice(0, 5).map(line => Number(/page-(\d+)\.png/u.exec(line)[1]));
    expect(printed).toEqual(selectSamplePages(pages, 5, plan).map(page => page.pdf_page));
    expect(new Set(printed.map(pdfPage => plan.partitions.find(partition => pdfPage >= partition.from_pdf_page && pdfPage <= partition.to_pdf_page).interval)).size).toBe(5);
    const characterCounts = new Map(pages.map(page => [page.pdf_page, page.scout.character_count]));
    expect(replaySamplePlan(plan, characterCounts)).toEqual(plan);
  }, 120000);

  it('prepares the remaining pages before full recognition after a verified selection', async () => {
    const file = name => path.join(root, name);
    const write = (name, value) => fs.writeFileSync(file(name), value);
    const json = (name, data) => write(name, JSON.stringify(data));
    const svg = Buffer.from(`<svg width="250" height="230" xmlns="http://www.w3.org/2000/svg">
      <rect width="250" height="230" fill="#000" fill-opacity="0.75"/>
      <rect x="10" y="10" width="230" height="210" fill="#eee8d8"/>
    </svg>`);
    await sharp(svg).png().toFile(file('template.png'));
    fs.copyFileSync(file('template.png'), file('image.png'));
    write('book.pdf', 'book');
    write('dan.traineddata', 'dan');
    write('frk.traineddata', 'frk');
    write('pdfinfo', '#!/bin/sh\necho "Pages: 3"\n');
    write('pdftoppm', `#!/bin/sh
case "$1" in -v|--version) echo "pdftoppm version test"; exit 0 ;; esac
from=1
to=1
prefix=""
takes_value=""
for arg in "$@"; do
  if [ "$takes_value" = "from" ]; then from=$arg; takes_value=""; continue; fi
  if [ "$takes_value" = "to" ]; then to=$arg; takes_value=""; continue; fi
  if [ "$takes_value" = "skip" ]; then takes_value=""; continue; fi
  case "$arg" in
    -f) takes_value="from" ;;
    -l) takes_value="to" ;;
    -r) takes_value="skip" ;;
    -*) ;;
    *) prefix=$arg ;;
  esac
done
i=$from
while [ $i -le $to ]; do cp "${root}/template.png" "\${prefix}-\${i}.png"; i=$((i+1)); done
`);
    write('tesseract', `#!/bin/sh
case "$1" in
  --list-langs) echo 'List of available languages in "${root}" (2):'; echo dan; echo frk ;;
  --version) echo test ;;
  *) echo "$4" ;;
esac`);
    for (const tool of ['pdfinfo', 'pdftoppm', 'tesseract']) fs.chmodSync(file(tool), 0o755);
    json('bundle.json', { source: { kind: 'file', sha256: sha256File(file('book.pdf')) }, dpi: 300, page_count: 3 });
    write('pages.jsonl', `${JSON.stringify({
      pdf_page: 2, page_id: 'page-0002', scout: { character_count: 900 },
      variants: { original: { path: 'image.png', sha256: sha256File(file('image.png')) } },
    })}\n`);
    const run = command => spawnSync(process.execPath, ['tools/select-ocr-model', command, file('book.pdf'), root], {
      encoding: 'utf8', env: { ...process.env, PATH: root + path.delimiter + process.env.PATH, HOME: root, XDG_DATA_HOME: root },
    });
    fs.mkdirSync(file('truth'));
    write('truth/page-0002.txt', 'frk');
    const selected = run('select');
    if (selected.status !== 0) throw new Error(`select fejlede:\n${selected.stderr}\n${selected.stdout}`);
    const recognized = run('recognize');
    if (recognized.status !== 0) throw new Error(`recognize fejlede:\n${recognized.stderr}\n${recognized.stdout}`);
    const pages = fs.readFileSync(file('pages.jsonl'), 'utf8').trim().split('\n').map(line => JSON.parse(line));
    expect(pages.map(page => page.pdf_page)).toEqual([1, 2, 3]);
    expect(JSON.parse(fs.readFileSync(file('bundle.json'), 'utf8')).prepared_page_count).toBe(3);
    for (const page of pages) {
      expect(fs.readFileSync(file(`primary/${page.page_id}.txt`), 'utf8')).toBe('frk\n');
    }
  }, 60000);
});
