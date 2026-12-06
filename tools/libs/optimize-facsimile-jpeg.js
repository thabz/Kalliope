import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import sharp from 'sharp';

const command = promisify(execFile);
export const sha256 = buffer => createHash('sha256').update(buffer).digest('hex');

// Read APP/COM payloads across every scan, including markers after the first SOS.
export const jpegMetadata = buffer => {
  if (buffer.readUInt16BE(0) !== 0xffd8) throw new Error('Ikke en JPEG');
  const segments = [];
  let offset = 2;
  while (offset < buffer.length) {
    if (buffer[offset++] !== 0xff) throw new Error('Ugyldig JPEG-markør');
    while (buffer[offset] === 0xff) offset++;
    const marker = buffer[offset++];
    if (marker === 0xd9) return segments.sort();
    const length = buffer.readUInt16BE(offset);
    if (length < 2 || offset + length > buffer.length) throw new Error('Afkortet JPEG');
    if ((marker >= 0xe0 && marker <= 0xef) || marker === 0xfe) {
      segments.push(`${marker}:${buffer.subarray(offset + 2, offset + length).toString('hex')}`);
    }
    offset += length;
    if (marker === 0xda) {
      while (offset < buffer.length) {
        if (buffer[offset] !== 0xff) { offset++; continue; }
        const next = buffer[offset + 1];
        if (next === 0x00 || (next >= 0xd0 && next <= 0xd7)) { offset += 2; continue; }
        break;
      }
    }
  }
  throw new Error('JPEG mangler slutmarkør');
};

const decoded = async buffer => {
  const { data, info } = await sharp(buffer, { failOn: 'warning' })
    .removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
  return { width: info.width, height: info.height, channels: info.channels, hash: sha256(data) };
};

export const optimizeFacsimileJpeg = async (filename, tempDir, options = {}) => {
  const before = await fs.readFile(filename);
  const originalHash = sha256(before);
  // Some historical .jpg files contain PNG data. Preserve their complete
  // original bytes and record the exception; Sharp can still build JPEG thumbs.
  if (before[0] !== 0xff || before[1] !== 0xd8) {
    if (before.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) === false) {
      throw new Error(`Sidefilen er hverken JPEG eller PNG: ${filename}`);
    }
    const pixels = await decoded(before); // Validate only the recognized raster input.
    return { changed: false, before: before.length, after: before.length,
      originalHash, hash: originalHash, pixels, retainedReason: 'source-format-png' };
  }
  const temporary = path.join(tempDir, `${randomUUID()}.jpg`);
  await fs.mkdir(tempDir, { recursive: true });
  const originalStat = await fs.stat(filename);
  try {
    await (options.command ?? command)(options.jpegtran ?? process.env.KALLIOPE_JPEGTRAN ?? 'jpegtran',
      ['-copy', 'all', '-optimize', '-progressive', '-outfile', temporary, filename]);
    const candidate = await fs.readFile(temporary);
    if (candidate.length >= before.length) {
      return { changed: false, before: before.length, after: before.length, originalHash, hash: originalHash };
    }
    const originalMetadata = jpegMetadata(before);
    const metadataPreserved = JSON.stringify(originalMetadata) === JSON.stringify(jpegMetadata(candidate));
    const a = await decoded(before);
    const b = await decoded(candidate);
    if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`JPEG-pixels ændret: ${filename}`);
    const currentStat = await fs.stat(filename);
    if (currentStat.size !== originalStat.size || currentStat.mtimeMs !== originalStat.mtimeMs ||
        sha256(await fs.readFile(filename)) !== originalHash) {
      throw new Error(`Kildefil ændret under optimering: ${filename}`);
    }
    if (metadataPreserved === false) {
      return { changed: false, before: before.length, after: before.length,
        originalHash, hash: originalHash, pixels: a, retainedReason: 'jpeg-metadata-change',
        metadata: sha256(JSON.stringify(originalMetadata)) };
    }
    await fs.chmod(temporary, originalStat.mode & 0o777);
    await fs.rename(temporary, filename);
    return { changed: true, before: before.length, after: candidate.length,
      originalHash, hash: sha256(candidate), pixels: a, metadata: sha256(JSON.stringify(originalMetadata)) };
  } finally {
    await fs.rm(temporary, { force: true });
  }
};
