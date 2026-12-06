export const facsimileImageWidths = Object.freeze([250, 500, 800]);
export const facsimileJpegOptions = Object.freeze({ quality: 86, mozjpeg: true });

export const isFacsimileImage = src =>
  /^(?:https?:\/\/[^/]+)?\/(?:static\/)?facsimiles\//.test(src);

// Old documents and cached srcsets keep working after the old files are removed.
export const facsimileThumbnailRedirect = pathname => {
  const match = pathname.match(/^\/(?:static\/)?facsimiles\/([^/]+)\/([^/]+)\/t\/(\d{3,})-w(100|150|200|250|300|400|500|600|800)\.(jpg|webp)$/);
  if (match === null) return null;
  const [, poet, work, page, oldWidth, format] = match;
  const width = facsimileImageWidths.find(candidate => candidate >= Number(oldWidth));
  if (format === 'jpg' && width === Number(oldWidth)) return null;
  return `/facsimiles/${poet}/${work}/t/${page}-w${width}.jpg`;
};
