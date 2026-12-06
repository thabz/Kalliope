const thumbnailSrc = (src, width, ext) => {
  return src
    .replace(/^\//, '/generated/')
    .replace(/\.jpg$/, `-w${width}.${ext}`)
    .replace(/\/([^/]+)$/, '/t/$1');
};

const fallbackThumbnailSrc = (src, postfix) => {
  return src
    .replace(/^\//, '/generated/')
    .replace(/\/([^/]+)\.jpg$/, `/t/$1${postfix}`);
};

export { thumbnailSrc, fallbackThumbnailSrc, imageWidthsForSrc };
import { facsimileImageWidths, isFacsimileImage } from './facsimile-images.js';
import { availableImageWidths } from './commondata.js';

const imageWidthsForSrc = src => isFacsimileImage(src) === true
  ? facsimileImageWidths : availableImageWidths;
