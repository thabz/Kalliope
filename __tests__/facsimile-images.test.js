import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Picture from '../components/picture.js';
import { imageWidthsForSrc } from '../common/imagepaths.js';
import { facsimileThumbnailRedirect } from '../common/facsimile-images.js';

describe('facsimile image profile', () => {
  it('limits facsimile srcsets while retaining the other image profile', () => {
    const src = 'https://kalliope.org/static/facsimiles/poet/work/000.jpg';
    const html = renderToStaticMarkup(<Picture bare pictures={[{ src }]} />);
    expect(imageWidthsForSrc(src)).toEqual([250, 500, 800]);
    expect(html).toContain('000-w250.jpg 250w');
    expect(html).toContain('000-w500.jpg 500w');
    expect(html).toContain('000-w800.jpg 800w');
    expect(html).not.toContain('000-w100.jpg');
    expect(imageWidthsForSrc('/images/poet/p1.jpg')).toEqual([100, 150, 200, 250, 300, 400, 500, 600, 800]);
  });

  it.each(['/facsimiles', '/static/facsimiles'])(
    'redirects legacy sizes and WebP under %s without redirect loops', prefix => {
      for (const [width, target] of [[100,250],[150,250],[200,250],[300,500],[400,500],[600,800]]) {
        expect(facsimileThumbnailRedirect(`${prefix}/poet/work/t/1000-w${width}.jpg`))
          .toBe(`/facsimiles/poet/work/t/1000-w${target}.jpg`);
      }
      for (const width of [250,500,800]) {
        expect(facsimileThumbnailRedirect(`${prefix}/poet/work/t/000-w${width}.webp`))
          .toBe(`/facsimiles/poet/work/t/000-w${width}.jpg`);
        expect(facsimileThumbnailRedirect(`${prefix}/poet/work/t/000-w${width}.jpg`)).toBeNull();
      }
    }
  );
  it('does not redirect side originals, unknown sizes or other images', () => {
    for (const src of ['/facsimiles/p/w/000.jpg', '/images/p/t/000-w100.jpg', '/facsimiles/p/w/t/000-w999.jpg']) {
      expect(facsimileThumbnailRedirect(src)).toBeNull();
    }
  });
});

describe('nginx facsimile redirects', () => {
  it('uses the same redirect targets as the application for every legacy variant', () => {
    const { facsimileNginxLocations } = require('../tools/facsimile-nginx-locations.js');
    const blocks = [...facsimileNginxLocations().matchAll(/location ~ "([^"]+)" \{\n\s*return 302 \/facsimiles\/\$facsimile_legacy_page-w(\d+)\.jpg/g)];
    expect(blocks).toHaveLength(3);
    for (const prefix of ['/facsimiles', '/static/facsimiles']) {
      for (const width of [100,150,200,250,300,400,500,600,800]) {
        for (const ext of ['jpg','webp']) {
          const url = `${prefix}/poet/work/t/000-w${width}.${ext}`;
          const block = blocks.find(b => new RegExp(b[1]).test(url));
          expect(block == null ? null : `/facsimiles/poet/work/t/000-w${block[2]}.jpg`).toBe(facsimileThumbnailRedirect(url));
        }
      }
    }
  });
});
