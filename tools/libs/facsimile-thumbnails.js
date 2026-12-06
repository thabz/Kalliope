import path from 'node:path';
import { facsimileImageWidths, facsimileJpegOptions } from '../../common/facsimile-images.js';
import { buildThumbnails } from './thumbnails.js';

export const facsimileThumbnailOutputPath = (filename, width, ext) =>
  path.join(path.dirname(filename), 't', `${path.basename(filename, '.jpg')}-w${width}.${ext}`);

export const buildFacsimileThumbnails = root => buildThumbnails(root, null, {
  widths: facsimileImageWidths,
  resizeOptions: { ...facsimileJpegOptions, exactAspectRatio: true },
  thumbnailOutputPath: facsimileThumbnailOutputPath,
  sourceFilter: (filename, entry) => {
    if (entry.name.startsWith('.')) return false;
    const depth = path.relative(root, filename).split(path.sep).length;
    return (entry.isDirectory() === true && depth <= 2) ||
      (entry.isFile() === true && depth === 3 && /^\d{3,}\.jpg$/.test(entry.name));
  },
});
