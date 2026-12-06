import fs from 'node:fs';
import path from 'node:path';
import { facsimileImageWidths } from '../common/facsimile-images.js';

const thumbnailPattern = new RegExp(
  `^[^/.][^/]*\\/[^/.][^/]*\\/t\\/\\d{3,}-w(?:${facsimileImageWidths.join('|')})\\.jpg$`
);

// Only the formats and paths published by the current facsimile builder.
// Symlinks, hidden directories and extraction/encoding scratch files stay local.
// Normalize permissions only for approved files and their parent directories.
const approvedFile = filename =>
  /^[^/.][^/]*\/[^/.][^/]*\.[pP][dD][fF]$/.test(filename) ||
  /^[^/.][^/]*\/[^/.][^/]*\/\d{3,}\.jpg$/.test(filename) ||
  thumbnailPattern.test(filename);

const sourceDir = process.argv[2];
if (sourceDir == null) {
  throw new Error('Brug: node tools/prepare-facsimile-sync.js FACSIMILEMAPPE');
}

const preparedDirectories = new Set();
fs.chmodSync(sourceDir, 0o755);
const walk = (directory, parts = []) => {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const relativeParts = [...parts, entry.name];
    const filename = path.join(directory, entry.name);
    if (entry.isDirectory() === true && parts.length < 3 &&
        (parts.length !== 2 || entry.name === 't')) {
      walk(filename, relativeParts);
    } else if (entry.isFile() === true && approvedFile(relativeParts.join('/')) === true) {
      for (let depth = 1; depth < relativeParts.length; depth++) {
        const parent = `${relativeParts.slice(0, depth).join('/')}/`;
        if (preparedDirectories.has(parent) === false) {
          fs.chmodSync(path.join(sourceDir, parent), 0o755);
          preparedDirectories.add(parent);
        }
      }
      fs.chmodSync(filename, 0o644);
      process.stdout.write(`${relativeParts.join('/')}\0`);
    }
  }
};

walk(sourceDir);
