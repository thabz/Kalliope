import fs from 'node:fs';
import os from 'node:os';
import { join } from 'node:path';
import { publishMetadataXml } from '../tools/build-static/metadata-xml.js';
import { debugLinks, workCounts } from '../common/debug-metadata.js';
import { textPath } from '../common/paths.js';

test('copies metadata verbatim, handles updates and removes only obsolete metadata', () => {
  const root = fs.mkdtempSync(join(os.tmpdir(), 'kalliope-xml-'));
  try {
    const info = 'fdirs/poet/info.xml';
    const article = 'content/keywords/genre.xml';
    for (const dir of ['fdirs/poet', 'content/keywords']) fs.mkdirSync(join(root, dir), { recursive: true });
    fs.writeFileSync(join(root, info), '<person/>');
    fs.writeFileSync(join(root, article), '<keyword>Ø</keyword>');
    publishMetadataXml(new Map([['poet', {}]]), root);
    const output = join(root, 'public/api');
    expect(fs.readFileSync(join(output, 'poet/info.xml'), 'utf8')).toBe('<person/>');
    expect(fs.readFileSync(join(output, 'keywords/genre.xml'), 'utf8')).toBe('<keyword>Ø</keyword>');
    fs.writeFileSync(join(output, 'poet/work.xml'), '<work/>');
    fs.writeFileSync(join(root, info), '<person id="poet"/>');
    fs.unlinkSync(join(root, article));
    publishMetadataXml(new Map([['poet', {}]]), root);
    expect(fs.readFileSync(join(output, 'poet/info.xml'), 'utf8')).toBe('<person id="poet"/>');
    expect(fs.existsSync(join(output, 'keywords/genre.xml'))).toBe(false);
    publishMetadataXml(new Map(), root);
    expect(fs.existsSync(join(output, 'poet/info.xml'))).toBe(false);
    expect(fs.existsSync(join(output, 'poet/work.xml'))).toBe(true);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('uses the work owner for XML and the occurrence id for JSON', () => {
  const links = debugLinks({ kind: 'text', poet: { id: 'author' },
    work: { poet_id: 'collection', id: '1900' }, text: { id: 'author123' } });
  expect(links.xml).toBe('/api/collection/1900.xml');
  expect('public' + links.json).toBe(textPath('author123'));
});

test('counts distinct indexed texts and groups works by status and type', () => {
  expect(workCounts([{ type: 'poetry', status: 'complete' }], [{ id: 'a' }, { id: 'a' }]))
    .toEqual({ texts: 1, type: { poetry: 1 }, status: { complete: 1 } });
});

test('links to the same search with escaped filters and page', () => {
  const links = debugLinks({ kind: 'search', country: 'dk', query: 'øl & vin',
    keywordFilters: [{ id: 'a' }, { id: 'b' }], resultPage: 2 });
  expect(links.json).toBe('/search?country=dk&query=%C3%B8l%20%26%20vin&page=2&poetId=&keyword=a%2Cb');
});

test('picture sources follow the artwork owner, portrait or parent work', () => {
  const parent = { kind: 'work', poet: { id: 'a' }, work: { id: '1900' } };
  const links = picture => debugLinks({ kind: 'picture', picture }, parent);
  expect(links({ src: '/images/a/cover.jpg' }).xml).toBe('/api/a/1900.xml');
  expect(links({ src: '/images/b/p1.jpg' }).file).toBe('fdirs/b/portraits.xml');
  expect(links({ src: '/images/b/art.jpg', artist: { id: 'b' } }).file).toBe('fdirs/b/artwork.xml');
});
