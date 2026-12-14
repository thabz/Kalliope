import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { discoverModels, samplePages, score } from '../tools/ocr-selection.js';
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
});
