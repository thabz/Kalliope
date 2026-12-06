import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import sharp from 'sharp';
import { facsimileImageWidths, facsimileJpegOptions } from '../common/facsimile-images.js';
import { optimizeFacsimileJpeg, sha256 } from './libs/optimize-facsimile-jpeg.js';
import { buildFacsimileThumbnails, facsimileThumbnailOutputPath } from './libs/facsimile-thumbnails.js';

// Operates only on already extracted pages. Never opens a PDF.
const root = path.resolve(process.argv[2] ?? 'facsimiles');
const stateDir = path.resolve(process.argv[3] ?? path.join(path.dirname(root), 'facsimile-maintenance-state'));
if (stateDir === root || stateDir.startsWith(`${root}${path.sep}`)) {
  throw new Error('Tilstand og arbejdsfiler skal ligge uden for facsimilemappen');
}
fs.mkdirSync(stateDir, { recursive: true });
const manifestPath = path.join(stateDir, 'pages.jsonl');
const previous = new Map();
if (fs.existsSync(manifestPath)) {
  for (const line of fs.readFileSync(manifestPath, 'utf8').trim().split('\n')) {
    if (line === '') continue;
    const record = JSON.parse(line);
    previous.set(record.path, record);
  }
}
sharp.concurrency(1);
sharp.cache({ memory: 32 });
const pages = [];
for (const poet of fs.readdirSync(root, { withFileTypes: true })) {
  if (poet.isDirectory() === false || poet.name.startsWith('.')) continue;
  const poetDir = path.join(root, poet.name);
  for (const work of fs.readdirSync(poetDir, { withFileTypes: true })) {
    if (work.isDirectory() === false || work.name.startsWith('.')) continue;
    const workDir = path.join(poetDir, work.name);
    for (const page of fs.readdirSync(workDir, { withFileTypes: true })) {
      if (page.isFile() === true && /^\d{3,}\.jpg$/.test(page.name)) pages.push(path.join(workDir, page.name));
    }
  }
}
const start = performance.now();
const concurrency = Number(process.env.KALLIOPE_OPTIMIZE_CONCURRENCY ?? 2);
if (Number.isInteger(concurrency) === false || concurrency < 1) throw new Error('Ugyldig samtidighed');
const processPage = async filename => {
  const relative = path.relative(root, filename);
  const old = previous.get(relative);
  if (old != null && old.hash === sha256(fs.readFileSync(filename))) return;
  const result = await optimizeFacsimileJpeg(filename, path.join(stateDir, 'temp'));
  const record = { path: relative, ...result };
  fs.appendFileSync(manifestPath, `${JSON.stringify(record)}\n`);
  previous.set(relative, record);
};
let index = 0;
let failure = null;
await Promise.all(Array.from({ length: concurrency }, async () => {
  while (failure === null && index < pages.length) {
    const filename = pages[index++];
    try { await processPage(filename); } catch (error) { failure = error; }
  }
}));
if (failure !== null) throw failure;

await buildFacsimileThumbnails(root);
const outputs = [];
let outputBytes = 0;
for (const filename of pages) {
  const record = previous.get(path.relative(root, filename));
  outputs.push({ path: record.path, hash: record.hash, bytes: record.after });
  const source = await sharp(filename, { failOn: 'warning' }).metadata();
  for (const width of facsimileImageWidths) {
    const file = facsimileThumbnailOutputPath(filename, width, 'jpg');
    const data = fs.readFileSync(file);
    const { info } = await sharp(data, { failOn: 'warning' }).raw().toBuffer({ resolveWithObject: true });
    const expectedWidth = Math.min(width, source.width);
    if (info.width !== expectedWidth || info.height !== Math.max(1, Math.round(source.height * expectedWidth / source.width))) {
      throw new Error(`Forkerte miniaturemål: ${file}`);
    }
    outputBytes += data.length;
    outputs.push({ path: path.relative(root, file), hash: sha256(data), bytes: data.length });
  }
}
const stats = { pages: pages.length, optimized: [...previous.values()].filter(r => r.changed === true).length,
  sourceBeforeBytes: [...previous.values()].reduce((sum, r) => sum + r.before, 0),
  sourceAfterBytes: [...previous.values()].reduce((sum, r) => sum + r.after, 0),
  retainedSources: [...previous.values()].filter(r => r.retainedReason != null)
    .map(r => ({ path: r.path, reason: r.retainedReason })),
  thumbnailBytes: outputBytes, elapsedMs: performance.now() - start,
  profile: { widths: facsimileImageWidths, jpeg: facsimileJpegOptions }, versions: sharp.versions };
fs.writeFileSync(path.join(stateDir, 'outputs.json'), JSON.stringify(outputs));
fs.writeFileSync(path.join(stateDir, 'summary.json'), JSON.stringify(stats, null, 2));
console.log(JSON.stringify(stats));
