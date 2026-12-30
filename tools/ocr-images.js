import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { preparePageImage, runCommand } from '../.agents/skills/prepare-fraktur-ocr/scripts/fraktur-ocr.js';

const number = /^[+-]?(?:\d+\.?\d*|\.\d+)$/u;
const reference = /^(\d+) (\d+) R$/u;
const stream = (pdf, ref, raw = false) => {
  const [, id, generation] = reference.exec(ref);
  return runCommand('qpdf', [
    `--show-object=${id},${generation}`, raw ? '--raw-stream-data' : '--filtered-stream-data', pdf,
  ], { encoding: 'buffer' }).stdout;
};

// Accept only the line-oriented, non-painting OCR layer used in KB scans.
// Text rendering mode persists across BT/ET, but not across a graphics restore.
const invisibleText = (content, fonts, resolve) => {
  const lines = content.trim().split(/[\r\n]+/u).map(line => line.trim());
  if (lines.shift() !== 'q' || lines.pop() !== 'Q') return false;
  let hidden = false;
  let inText = false;
  for (const line of lines) {
    if (line === 'BT' && !inText) inText = true;
    else if (line === 'ET' && inText) inText = false;
    else if (!inText) return false;
    else if (line === '3 Tr') hidden = true;
    // Moving to the next line and selecting black do not paint anything.
    else if (line === 'T*' || line === '0 0 0 rg') continue;
    else if (/^\((?:[^()\\]|\\.)*\) Tj$/u.test(line) && hidden) continue;
    else {
      const [a, b, op, ...extra] = line.split(/[ \t]+/u);
      if (extra.length) return false;
      if (op === 'Tf' && number.test(b) && /^\/\w+$/u.test(a)
        && ['/Type1', '/TrueType'].includes(resolve(fonts?.[a])?.['/Subtype'])) continue;
      if (op === 'TD' && number.test(a) && number.test(b)) continue;
      if (!op && ['Tc', 'Ts', 'Tz'].includes(b) && number.test(a)) continue;
      return false;
    }
  }
  return !inText;
};

export const scanPlan = (entry, objects, read) => {
  const resolve = value => typeof value === 'string' ? objects['obj:' + value]?.value : value;
  const page = resolve(entry.object);
  if (entry.images.length !== 1 || ![1, 2].includes(entry.contents.length)
    || page['/Annots'] || page['/Group'] || page['/UserUnit'] != null) return null;
  // Resolve inherited page attributes. Missing or cyclic parents are ambiguous.
  const attrs = {};
  const seen = new Set();
  for (let node = page; node; node = resolve(node['/Parent'])) {
    if (seen.has(node)) return null;
    seen.add(node);
    for (const key of ['/MediaBox', '/CropBox', '/Rotate', '/Resources']) attrs[key] ??= node[key];
    if (node['/Parent'] && !resolve(node['/Parent'])) return null;
  }
  const box = attrs['/MediaBox'];
  if ((attrs['/Rotate'] ?? 0) !== 0 || !Array.isArray(box) || box.length !== 4
    || box[0] !== 0 || box[1] !== 0 || !box.every(Number.isFinite)
    || JSON.stringify(attrs['/CropBox'] ?? box) !== JSON.stringify(box)) return null;

  const [image] = entry.images;
  const dict = objects['obj:' + image.object]?.stream?.dict;
  const resources = resolve(attrs['/Resources']);
  if (!dict || resolve(resources?.['/XObject'])?.[image.name] !== image.object
    || resources['/ColorSpace'] || !/^\/[A-Za-z0-9_.-]+$/u.test(image.name)
    || !['/DCTDecode', '/JPXDecode'].includes(dict['/Filter'])
    || dict['/BitsPerComponent'] !== 8 || dict['/Subtype'] !== '/Image'
    || ['/Decode', '/DecodeParms', '/Mask', '/SMask', '/ImageMask', '/SMaskInData', '/OC', '/Alternates', '/F']
      .some(key => key in dict)) return null;
  const color = dict['/ColorSpace'];
  const profile = Array.isArray(color) && color[0] === '/ICCBased' ? color[1] : null;
  if (profile ? objects['obj:' + profile]?.stream?.dict?.['/N'] !== 3
    : !['/DeviceRGB', '/DeviceGray'].includes(color)) return null;

  const tokens = read(entry.contents[0]).trim().split(/[ \t\r\n]+/u);
  if (tokens.length > 13) return null;
  while (tokens[0] === 'q' && tokens.at(-1) === 'Q') {
    tokens.shift();
    tokens.pop();
  }
  if (tokens.length !== 9 || tokens.slice(6).join(' ') !== `cm ${image.name} Do`
    || !tokens.slice(0, 6).every(token => number.test(token))) return null;
  const [w, b, c, h, x, y] = tokens.map(Number);
  const width = dict['/Width'];
  const height = dict['/Height'];
  const dpi = Math.round(72 * width / w);
  // Limit rounding at each edge to half a source pixel.
  if (b || c || w <= 0 || h <= 0 || !Number.isInteger(dpi) || dpi < 1
    || Math.round(72 * height / h) !== dpi
    || Math.max(Math.abs(x), Math.abs(x + w - box[2])) * width / w > 0.50001
    || Math.max(Math.abs(y), Math.abs(y + h - box[3])) * height / h > 0.50001) return null;
  if (entry.contents.length === 2
    && !invisibleText(read(entry.contents[1]), resolve(resources['/Font']), resolve)) return null;
  return { ref: image.object, format: dict['/Filter'] === '/JPXDecode' ? 'jp2' : 'jpg', profile, width, height, dpi };
};

export const inspectPdf = pdf => {
  try {
    const { pages, qpdf } = JSON.parse(runCommand('qpdf', ['--json', '--json-key=pages', '--json-key=qpdf', pdf]).stdout);
    return n => scanPlan(pages[n - 1], qpdf[1], ref => stream(pdf, ref).toString('latin1'));
  } catch {
    return () => null;
  }
};

const extract = async (pdf, plan, dir) => {
  const file = path.join(dir, 'scan.' + plan.format);
  fs.writeFileSync(file, stream(pdf, plan.ref, true));
  const icc = path.join(dir, 'scan.icc');
  if (plan.profile) fs.writeFileSync(icc, stream(pdf, plan.profile));
  const start = performance.now();
  let decoded = file;
  if (plan.format === 'jp2') {
    decoded = path.join(dir, 'scan.tif');
    runCommand('opj_decompress', ['-i', file, '-o', decoded]);
  }
  const meta = await sharp(decoded).metadata();
  if (meta.format !== (plan.format === 'jp2' ? 'tiff' : 'jpeg') || meta.width !== plan.width || meta.height !== plan.height || meta.hasAlpha
    || (meta.pages ?? 1) !== 1 || ![1, 3].includes(meta.channels)) throw new Error('Afvigende billeddata');
  // PDF geometry takes precedence over EXIF orientation. Apply the PDF profile.
  const input = path.join(dir, 'input.png');
  if (plan.profile) {
    runCommand('magick', [decoded, '-strip', '-profile', icc, '-define', 'png:compression-level=0', input]);
  } else {
    await sharp(decoded).png({ compressionLevel: 0 }).toFile(input);
  }
  return { input, start };
};

export const prepareImage = async (pdf, root, n, inspect, fallback) => {
  const id = 'page-' + String(n).padStart(4, '0');
  fs.mkdirSync(root, { recursive: true });
  const dir = fs.mkdtempSync(path.join(root, '.ocr-'));
  const start = performance.now();
  try {
    let source;
    let plan;
    if (inspect) {
      try {
        plan = inspect(n);
        if (plan) source = await extract(pdf, plan, dir);
      } catch {
        // Unsupported encodings and optional tools must never block rendering.
      }
    }
    if (!source && fallback) return fallback;
    const direct = Boolean(source);
    if (!source) {
      const prefix = path.join(dir, 'render');
      runCommand('pdftoppm', ['-f', String(n), '-singlefile', '-r', '300', '-png', pdf, prefix]);
      source = { input: prefix + '.png', start: performance.now() };
    }
    const ready = performance.now();
    const output = direct ? path.join(root, 'native') : root;
    let page;
    try {
      page = await preparePageImage(source.input, output, id, { dpi: direct ? plan.dpi : 300 });
    } catch (error) {
      if (!direct) throw error;
      return fallback ?? prepareImage(pdf, root, n);
    }
    if (direct) {
      for (const variant of Object.values(page.variants)) variant.path = path.join('native', variant.path);
    }
    return { ...page, pdf_page: n, method: direct ? plan.format : 'render',
      timing_ms: { extract_or_render: source.start - start, decode: ready - source.start, prepare: performance.now() - ready } };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
};
