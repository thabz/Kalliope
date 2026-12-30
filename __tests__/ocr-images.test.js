import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import sharp from 'sharp';
import { scanPlan } from '../tools/ocr-images.js';
import { chooseImages } from '../tools/ocr-selection.js';

const paint = 'q 72 0 0 72 0 0 cm /Scan Do Q';
const plan = ({ page = {}, image = {}, content = paint, layer, count = 1 } = {}) => {
  const streams = layer ? [content, layer] : [content];
  return scanPlan({
    object: 'page', contents: streams.map((_, i) => i),
    images: Array(count).fill({ name: '/Scan', object: 'image' }),
  }, {
    'obj:page': { value: { '/MediaBox': [0, 0, 72, 72], '/Resources': { '/XObject': { '/Scan': 'image' } }, ...page } },
    'obj:image': { stream: { dict: {
      '/Filter': '/JPXDecode', '/Subtype': '/Image', '/BitsPerComponent': 8,
      '/ColorSpace': '/DeviceRGB', '/Width': 250, '/Height': 250, ...image,
    } } },
  }, i => streams[i]);
};

it('accepts a single upright image with an invisible text layer', () => {
  expect(plan({ layer: 'q\nBT\n3 Tr\n0 0 0 rg\n(a) Tj\nT*\n(b) Tj\nET\nQ' })).toMatchObject({ format: 'jp2', dpi: 250 });
});

it.each([
  { page: { '/Annots': ['stamp'] } }, { page: { '/Rotate': 90 } },
  { page: { '/CropBox': [0, 0, 70, 72] } }, { count: 2 },
  { image: { '/SMask': 'mask' } }, { image: { '/Mask': [0, 1] } },
  { image: { '/Decode': [1, 0] } }, { image: { '/Filter': '/FlateDecode' } },
  { content: 'q -72 0 0 72 72 0 cm /Scan Do Q' }, { content: 'q 72 0 0 72 0 1 cm /Scan Do Q' },
  { content: paint + ' 0 0 2 2 re f' }, { layer: 'q\nBT\n(a) Tj\nET\nQ' },
  { layer: 'q\nBT\n3 Tr\n(a) Tj\n0 Tr\n(b) Tj\nET\nQ' },
])('renders ambiguous page %j', options => expect(plan(options)).toBeNull());

it('keeps the lower CER and rejects model ties across image methods', () => {
  const scores = (a, b) => [{ model: 'a', errors: a }, { model: 'b', errors: b }];
  const select = (...pair) => chooseImages(scores(2, 4), scores(...pair));
  expect(select(3, 5)).toMatchObject({ policy: 'render', selected: 'a' });
  expect(select(2, 3)).toMatchObject({ policy: 'native', selected: 'a' });
  expect(select(4, 1)).toMatchObject({ policy: 'native', selected: 'b' });
  expect(select(4, 2).selected).toBeNull();
});

// Real PDF operators, JPEG bytes and xref offsets. Only OCR is stubbed.
const mixedPdf = async () => {
  const jpeg = await sharp({ create: { width: 150, height: 150, channels: 3, background: 'white' } }).jpeg().toBuffer();
  const stream = (data, fields = '') => `<< ${fields} /Length ${data.length} >>\nstream\n${data}\nendstream`;
  const page = id => `<< /Type /Page /Parent 2 0 R /Resources << /XObject << /Scan 5 0 R >> >> /Contents ${id} 0 R >>`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Count 3 /Kids [3 0 R 4 0 R 8 0 R] /MediaBox [0 0 72 72] >>',
    page(6), page(7),
    stream(jpeg.toString('latin1'), '/Type /XObject /Subtype /Image /Width 150 /Height 150 /BitsPerComponent 8 /ColorSpace /DeviceRGB /Filter /DCTDecode'),
    stream(paint), stream(paint + ' 0 0 30 30 re f'), page(6),
  ];
  let pdf = '%PDF-1.4\n';
  let xref = 'xref\n0 9\n0000000000 65535 f \n';
  objects.forEach((value, i) => {
    xref += String(pdf.length).padStart(10, '0') + ' 00000 n \n';
    pdf += `${i + 1} 0 obj\n${value}\nendobj\n`;
  });
  return Buffer.from(pdf + xref + 'trailer\n<< /Size 9 /Root 1 0 R >>\nstartxref\n' + pdf.length + '\n%%EOF\n', 'latin1');
};

const available = ['qpdf', 'pdfinfo', 'pdftoppm'].every(tool => !spawnSync(tool, ['--version']).error);
(available ? it : it.skip)('uses the verified mixed sample for OCR and invalidates it when rendering wins', async () => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'mixed-ocr-')));
  const file = name => path.join(root, name);
  const write = (name, data) => fs.writeFileSync(file(name), data);
  const read = name => JSON.parse(fs.readFileSync(file(name), 'utf8'));
  const run = command => execFileSync(process.execPath, ['tools/select-ocr-model', command, file('book.pdf'), root], {
    env: { ...process.env, PATH: root + path.delimiter + process.env.PATH, HOME: root, XDG_DATA_HOME: root },
    stdio: 'pipe',
  });
  try {
    write('book.pdf', await mixedPdf());
    write('dan.traineddata', 'dan');
    write('frk.traineddata', 'frk');
    write('tesseract', `#!/bin/sh
case "$1" in
  --list-langs) echo 'List of available languages in "${root}" (2):'; echo dan; echo frk ;;
  --version) echo test ;;
  *) case "$*" in
    *page-0003.png*tsv) echo header ;;
    *tsv) printf 'header\\n1\\t1\\t1\\t1\\t1\\t1\\t1\\t1\\t1\\t1\\t99\\t%055d\\n' 0 ;;
    *'-l dan '*) echo wrong ;;
    *'/native/'*) echo native ;;
    *) echo render ;;
  esac ;;
esac`);
    fs.chmodSync(file('tesseract'), 0o755);
    run('prepare');
    write('truth/page-0001.txt', 'native');
    write('truth/page-0002.txt', 'render');
    run('select');
    run('recognize');
    const images = read('primary-images.json');
    expect(images.map(p => [p.pdf_page, p.method, p.dpi])).toEqual([[1, 'jpg', 150], [2, 'render', 300], [3, 'jpg', 150]]);
    const sample = read('ocr-selection.json').sample;
    expect(sample.map(p => p.image_sha256)).toEqual(images.slice(0, 2).map(p => p.image_sha256));
    expect((await sharp(file(images[0].path)).metadata()).width).toBe(150);
    expect((await sharp(file(images[1].path)).metadata()).width).toBe(300);
    expect(fs.readFileSync(file('primary/page-0001.txt'), 'utf8')).toBe('native\n');
    write(images[0].path, 'changed');
    expect(() => run('verify')).toThrow(/direkte/u);
    write('truth/page-0001.txt', 'render');
    run('select');
    expect(fs.existsSync(file('primary'))).toBe(false);
    run('recognize');
    expect(read('primary-images.json').map(p => p.dpi)).toEqual([300, 300, 300]);
    expect(fs.readFileSync(file('primary/page-0001.txt'), 'utf8')).toBe('render\n');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}, 30000);
