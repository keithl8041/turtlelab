const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

process.env.AI_API_KEY = '';
process.env.COMMUNITY_GALLERY_TABLE_SAS_URL = '';
process.env.ADMIN_NOTIFICATION_WEBHOOK_URL = '';
process.env.COMMUNITY_GALLERY_CACHE_FILE = process.env.COMMUNITY_GALLERY_CACHE_FILE
  || path.join(os.tmpdir(), `turtlelab-community-gallery-${Date.now()}-${Math.random().toString(36).slice(2)}.json`);
const { server } = require('../server');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const SITE_URL = 'https://turtlescript.fun/';

test('static SEO files are served with the right headers and point at real files', async (t) => {
  await new Promise((resolve, reject) => {
    server.listen(0, '127.0.0.1', (error) => (error ? reject(error) : resolve()));
  });
  t.after(() => {
    server.close();
  });

  const { port } = server.address();
  const get = (pathname) => fetch(`http://127.0.0.1:${port}${pathname}`);

  const expectedTypes = {
    '/robots.txt': 'text/plain',
    '/sitemap.xml': 'application/xml',
    '/site.webmanifest': 'application/manifest+json',
    '/favicon.ico': 'image/x-icon',
    '/favicon.svg': 'image/svg+xml',
    '/og-image.png': 'image/png',
    '/fonts/fredoka-latin.woff2': 'font/woff2'
  };
  for (const [pathname, type] of Object.entries(expectedTypes)) {
    const response = await get(pathname);
    assert.equal(response.status, 200, pathname);
    assert.ok(response.headers.get('content-type').startsWith(type), pathname);
  }

  const robots = await (await get('/robots.txt')).text();
  // \r? because Windows checkouts may convert the file to CRLF line endings.
  assert.match(robots, /^Sitemap: https:\/\/turtlescript\.fun\/sitemap\.xml\r?$/m);
  assert.match(robots, /^Disallow: \/api\/\r?$/m);

  const sitemap = await (await get('/sitemap.xml')).text();
  assert.match(sitemap, new RegExp(`<loc>${SITE_URL}</loc>`));
  // Every page in the sitemap is served at its clean URL and names itself as the canonical one.
  for (const [, loc] of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const pathname = loc.slice(SITE_URL.length - 1);
    const page = await get(pathname);
    assert.equal(page.status, 200, pathname);
    assert.match(await page.text(), new RegExp(`<link rel="canonical" href="${loc}" />`), pathname);
  }

  const manifest = await (await get('/site.webmanifest')).json();
  for (const icon of manifest.icons) {
    assert.ok(fs.existsSync(path.join(PUBLIC_DIR, icon.src)), `manifest icon ${icon.src} exists`);
  }

  const adminResponse = await get('/admin');
  assert.equal(adminResponse.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.match(await adminResponse.text(), /<meta name="robots" content="noindex, nofollow" \/>/);

  const homeResponse = await get('/');
  assert.equal(homeResponse.headers.get('x-robots-tag'), null);
  const html = await homeResponse.text();
  assert.match(html, /<meta\s+name="description"\s+content="[^"]{50,160}"/);
  assert.match(html, new RegExp(`<link rel="canonical" href="${SITE_URL}" />`));
  assert.match(html, new RegExp(`<meta property="og:url" content="${SITE_URL}" />`));

  const ogImage = html.match(/<meta property="og:image" content="([^"]+)"/)[1];
  assert.ok(ogImage.startsWith(SITE_URL), 'og:image is an absolute URL on the site');
  assert.ok(fs.existsSync(path.join(PUBLIC_DIR, ogImage.slice(SITE_URL.length))), 'og:image file exists');

  const jsonLd = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const app = jsonLd['@graph'].find((node) => node['@type'] === 'WebApplication');
  assert.equal(app.url, SITE_URL);
  assert.equal(app.isAccessibleForFree, true);
});

test('static files can be cached at the edge and revalidated, API responses cannot', async (t) => {
  await new Promise((resolve, reject) => {
    server.listen(0, '127.0.0.1', (error) => (error ? reject(error) : resolve()));
  });
  t.after(() => {
    server.close();
  });

  const { port } = server.address();
  const get = (pathname, headers) => fetch(`http://127.0.0.1:${port}${pathname}`, { headers });

  for (const pathname of ['/', '/app.js', '/examples.mjs', '/styles.css']) {
    const response = await get(pathname);
    assert.equal(response.headers.get('cache-control'), 'public, max-age=0, s-maxage=60', pathname);
    const etag = response.headers.get('etag');
    assert.match(etag, /^"[\w-]+"$/, pathname);

    const revalidated = await get(pathname, { 'If-None-Match': etag });
    assert.equal(revalidated.status, 304, pathname);
    assert.equal(await revalidated.text(), '', pathname);

    // Cloudflare turns the ETag into a weak one when it compresses the response.
    const weak = await get(pathname, { 'If-None-Match': `W/${etag}` });
    assert.equal(weak.status, 304, `${pathname} with a weak ETag`);

    const stale = await get(pathname, { 'If-None-Match': '"something-else"' });
    assert.equal(stale.status, 200, `${pathname} with an old ETag`);
  }

  assert.equal((await get('/og-image.png')).headers.get('cache-control'), 'public, max-age=604800');
  assert.equal((await get('/admin')).headers.get('cache-control'), 'private, no-cache');
  assert.equal((await get('/admin.js')).headers.get('cache-control'), 'private, no-cache');
  assert.equal((await get('/api/session/token-status')).headers.get('cache-control'), 'no-store');
  assert.equal((await get('/api/nope')).headers.get('cache-control'), 'no-store');
});
