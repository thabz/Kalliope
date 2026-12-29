// server.js
import next from 'next';
import * as routes from './routes.js';
import fs from 'fs';
import { createReadStream } from 'fs';
import { extname, resolve, sep } from 'path';
import { createServer } from 'http';
import { dirname } from 'path';
import { fileURLToPath } from 'url';
import elasticSearchClient from './tools/libs/elasticsearch-client.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const publicDirectory = resolve(__dirname, 'public');
const dev = process.env.NODE_ENV !== 'production';
const port = Number(process.argv[2] ?? process.env.PORT ?? 3000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error(`Invalid port: ${process.argv[2] ?? process.env.PORT}`);
}

process.env.PORT = String(port);

const app = next({ dev });
const handler = routes.getRequestHandler(app);
const rootStaticFiles = [
  '/sw.js',
  '/favicon.ico',
  '/robots.txt',
  '/sitemap.xml',
  '/manifest.json',
  '/google88bff7f4fb67a7b5.html',
  '/apple-touch-icon-120x120.png',
  '/apple-touch-icon-152x152.png',
  '/apple-touch-icon-180x180.png',
  '/apple-touch-icon-60x60.png',
  '/apple-touch-icon-76x76.png',
  '/apple-touch-icon.png', // 180x180
];

const readJSONIfExists = (path, fallback) => {
  try {
    return JSON.parse(fs.readFileSync(path));
  } catch (err) {
    if (err.code === 'ENOENT') {
      return fallback;
    }
    throw err;
  }
};

const worksRedirects = readJSONIfExists('public/api/redirects.json', {});
const redirects = [
  {
    from: /\/(..)\/ffront.cgi/,
    to: '/$1/works/${fhandle}',
  },
  {
    from: /\/ffront.cgi/,
    to: '/da/works/${fhandle}',
  },
  {
    from: /\/(..)\/fvaerker.pl/,
    to: '/$1/works/${fhandle}',
  },
  {
    from: /\/fvaerker.pl/,
    to: '/da/works/${fhandle}',
  },
  {
    from: /\/(..)\/fpop.pl/,
    to: '/$1/works/${fhandle}',
  },
  {
    from: /\/fpop.pl/,
    to: '/da/works/${fhandle}',
  },
  {
    from: /\/(..)\/digt.pl/,
    to: '/$1/text/${longdid}',
  },
  {
    from: /\/digt.pl/,
    to: '/da/text/${longdid}',
  },
  {
    from: /\/(..)\/biografi.cgi/,
    to: '/$1/bio/${fhandle}',
  },
  {
    from: /\/biografi.cgi/,
    to: '/da/bio/${fhandle}',
  },
  {
    from: /\/(..)\/vaerktoc.pl/,
    to: '/$1/work/${fhandle}/${vhandle}',
  },
  {
    from: /\/vaerktoc.pl/,
    to: '/da/work/${fhandle}/${vhandle}',
  },
  {
    from: /\/(..)\/vaerktoc.pl/,
    to: '/$1/work/${vid}',
  },
  {
    from: /\/vaerktoc.pl/,
    to: '/da/work/${vid}',
  },
  {
    // Smid både førsteliner og titler til titler
    from: /\/(..)\/flines.pl/,
    to: '/$1/texts/${fhandle}/titles',
  },
  {
    from: /\/(..)\/bibliography\/(.*)/,
    to: '/$1/mentions/$2',
  },
  {
    // Smid både førsteliner og titler til titler
    from: /\/flines.pl/,
    to: '/da/texts/${fhandle}/titles',
  },
  {
    from: /\/(..)\/keyword.cgi/,
    to: '/$1/keyword/${keyword}',
  },
  {
    from: /\/keyword.cgi/,
    to: '/da/keyword/${keyword}',
  },
  {
    from: /\/(..)\/fsekundaer.pl/,
    to: '/$1/bibliography/${fhandle}',
  },
  {
    from: /\/fsekundaer.pl/,
    to: '/da/bibliography/${fhandle}',
  },
  {
    from: /\/(..)\/poets.cgi/,
    to: '/$1/poets/dk/name',
  },
  {
    from: /\/poets.cgi/,
    to: '/da/poets/dk/name',
  },
  {
    from: /^(\/[a-z]{2}\/work)\/beyer\/1852$/,
    to: '$1/antologierdk/1852-vintergroent',
  },
  {
    from: /^(\/[a-z]{2}\/work)\/hanseno\/1918-2$/,
    to: '$1/antologierdk/1918-elskovsvers',
  },
  {
    from: /\/..\/work\/([^\/]+)\/(.*?)\.xml/,
    to: '/api/$1/$2.xml',
  },
  {
    from: /^(\/[a-z]{2}\/(?:works|work|bio|texts|mentions|portraits))\/hertzb(?=\/|$)(.*)/,
    to: '$1/boye$2',
  },
  {
    from: /(.*)\/winter(.*)/,
    to: '$1/winther$2',
  },
];

const cleanUpRedirectURLRegExp = /[^0-9a-zA-Z\-_\/]/g;
const rootStaticContentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.gz': 'application/x-ndjson',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.sqlite': 'application/vnd.sqlite3',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

const cacheControlForPath = pathname => {
  if (dev) {
    return 'no-cache';
  }
  if (pathname.indexOf('/_next/static/') === 0) {
    // 31536000 seconds = 365 days. Next.js filenames are content-hashed.
    return 'public, max-age=31536000, immutable';
  }
  if (
    pathname.indexOf('/api/') === 0 ||
    pathname.indexOf('/generated/') === 0 ||
    pathname === '/sitemap.xml'
  ) {
    // 43200 seconds = 12 hours. Build-static data changes when the XML changes.
    return 'public, max-age=43200';
  }
  if (
    pathname.indexOf('/images/') === 0 ||
    pathname.indexOf('/kunst/') === 0 ||
    pathname.indexOf('/fonts/') === 0 ||
    rootStaticFiles.indexOf(pathname) > -1
  ) {
    // 2592000 seconds = 30 days. These assets are comparatively stable.
    return 'public, max-age=2592000';
  }

  return 'no-cache';
};

const setCacheHeaders = (pathname, res) => {
  res.setHeader('Cache-Control', cacheControlForPath(pathname));
  res.setHeader(
    'Link',
    '</api/manifest.json>; rel="describedby"; type="application/json"'
  );
};

const serveRootStaticFile = (pathname, res) => {
  let decodedPathname;
  try {
    decodedPathname = decodeURIComponent(pathname);
  } catch {
    res.writeHead(400);
    res.end();
    return;
  }
  const path = resolve(publicDirectory, `.${decodedPathname}`);
  if (path.startsWith(`${publicDirectory}${sep}`) === false) {
    res.writeHead(403);
    res.end();
    return;
  }
  const stream = createReadStream(path);

  stream.on('open', () => {
    const contentType = rootStaticContentTypes[extname(path)];
    if (contentType != null) {
      res.setHeader('Content-Type', contentType);
    }
    stream.pipe(res);
  });
  stream.on('error', err => {
    res.writeHead(err.code === 'ENOENT' ? 404 : 500);
    res.end();
  });
};

app.prepare().then(() => {
  createServer((req, res) => {
    const requestUrl = new URL(req.url, 'http://localhost');
    const { pathname } = requestUrl;
    const query = Object.fromEntries(requestUrl.searchParams);
    setCacheHeaders(pathname, res);
    const localDebug = dev === true && /^localhost(:\d+)?$/i.test(req.headers.host ?? '') &&
      ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
    // Picture rights are editorial XML comments, never part of the public JSON.
    if (localDebug === true && /^\/debug-picture\/(fdirs\/[\w-]+\/(artwork|portraits)|content\/artwork)\.xml$/.test(pathname)) {
      const file = resolve(__dirname, pathname.slice('/debug-picture/'.length));
      res.setHeader('X-Debug-Root', encodeURIComponent(__dirname));
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
      createReadStream(file, { flags: fs.constants.O_NOFOLLOW })
        .on('error', () => { res.writeHead(404); res.end(); })
        .pipe(res);
      return;
    }
    if (localDebug === true && pathname.startsWith('/api/') && pathname.endsWith('.xml')) {
      res.setHeader('X-Debug-Root', encodeURIComponent(__dirname));
    }

    if (pathname.indexOf('/static/') === 0) {
      const location = req.url.replace(/^\/static/, '');
      res.writeHead(301, { Location: location });
      res.end();
      return;
    } else if (
      rootStaticFiles.indexOf(pathname) > -1 ||
      pathname.indexOf('/api/') === 0
    ) {
      serveRootStaticFile(pathname, res);
      return;
    } else if (
      pathname.indexOf('.cgi') > -1 ||
      pathname.indexOf('.pl') > -1 ||
      pathname.indexOf('/bibliography/') > -1 ||
      pathname.indexOf('/winter') > -1 ||
      /\/hertzb(?:\/|$)/.test(pathname) ||
      /\/work\/hanseno\/1918-2$/.test(pathname) ||
      /\/work\/beyer\/1852$/.test(pathname) ||
      (pathname.indexOf('.xml') > -1 && pathname.indexOf('/work/') > -1)
    ) {
      let done = false;
      redirects.forEach(descr => {
        const m = descr.from.exec(pathname);
        if (!done && m != null) {
          let missingParams = false;
          const to = descr.to
            .replace('$1', m[1])
            .replace('$2', m[2])
            .replace(/\${(.*?)}/g, (m, p1) => {
              if (query[p1] == null) {
                missingParams = true;
              }
              return query[p1];
            })
            .replace(cleanUpRedirectURLRegExp, '');
          if (!missingParams) {
            res.writeHead(301, { Location: to });
            res.end();
            done = true;
          }
        }
      });
      if (done) {
        return;
      }
    }
    if (pathname.indexOf('/search') === 0) {
      let debugQuery;
      elasticSearchClient
        .search(
          'kalliope',
          'text',
          query.country,
          query.poetId,
          query.query ?? '',
          query.page ?? 0,
          (query.keyword ?? '')
            .split(',')
            .map(keywordId => keywordId.trim())
            .filter(keywordId => keywordId.length > 0),
          localDebug === true ? body => { debugQuery = body; } : undefined
        )
        .then(result => {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.write(debugQuery == null ? result : JSON.stringify({ ...JSON.parse(result), debugQuery }));
          res.end();
        })
        .catch(err => {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.write(JSON.stringify({ error: err }));
          res.end();
        });
    } else if (worksRedirects[pathname] != null) {
      const to = worksRedirects[pathname].replace(cleanUpRedirectURLRegExp, '');
      //console.log('Redirecting to', to);
      res.writeHead(302, { Location: to });
      res.end();
    } else {
      //      if (pathname.match(/.(jpg|json)$/) == null) {
      //        console.log('        ' + pathname);
      //      }
      handler(req, res);
    }
  }).listen(port, err => {
    if (err) throw err;
    console.log(`> Ready on http://localhost:${port}`);
  });
});

// Assigning `query` into the params means that we still
// get the query string passed to our application
// i.e. /blog/foo?show-comments=true
//app.render(req, res, r.path, Object.assign(params, query));
