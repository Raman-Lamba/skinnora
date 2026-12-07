// Post-build: give every category and curated product its own HTML (title, description, canonical, JSON-LD) so
// crawlers and link previews get the right tags without running JS, then write 404.html, sitemap.xml, robots.txt.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { SEO_PAGES, pathFor, productPath, productSeo } from '../src/seo';
import { INITIAL_PRODUCTS } from '../src/data/mockProducts';

const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const SITE = (process.env.SITE_URL || (vercel ? `https://${vercel}` : 'http://localhost:3000')).replace(/\/$/, '');
const dist = path.resolve('dist');
const base = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const home = SEO_PAGES[0];
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const swap = (html: string, from: string, to: string) => {
  assert.ok(html.includes(from), `seo-pages: "${from}" not found in dist/index.html`);
  return html.split(from).join(to);
};
const crumbs = (...items: [string, string][]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [['Home', '/'] as [string, string], ...items].map(([name, p], i) => ({
    '@type': 'ListItem', position: i + 1, name, item: SITE + p,
  })),
});

interface Page { file: string; urlPath: string | null; title: string; description: string; image?: string; ld?: object[]; noindex?: boolean }

function render(p: Page) {
  let html = base;
  html = p.urlPath
    ? html.replace(/(<link rel="canonical" href=")[^"]*/, `$1${SITE}${p.urlPath}`).replace(/(<meta property="og:url" content=")[^"]*/, `$1${SITE}${p.urlPath}`)
    : html.replace(/\s*<link rel="canonical"[^>]*>/, '').replace(/\s*<meta property="og:url"[^>]*>/, '');
  if (p.noindex) html = html.replace(/(<meta name="robots" content=")[^"]*/, '$1noindex');
  html = swap(html, home.title, esc(p.title));
  html = swap(html, home.description, esc(p.description));
  if (p.image) {
    html = html
      .replace(/(<meta property="og:image" content=")[^"]*/, `$1${esc(p.image)}`)
      .replace(/\s*<meta property="og:image:(width|height)"[^>]*>/g, '');
  }
  for (const ld of p.ld ?? []) {
    html = html.replace('</head>', `  <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n  </head>`);
  }
  html = html.split('__SITE__').join(SITE);
  assert.ok(!html.includes('__SITE__'));
  const out = path.join(dist, p.file);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
}

const pages: Page[] = [
  ...SEO_PAGES.map((pg) => ({
    file: pg.slug ? `${pg.slug}.html` : 'index.html',
    urlPath: pathFor(pg.slug),
    title: pg.title,
    description: pg.description,
    ld: pg.slug ? [crumbs([pg.name, pathFor(pg.slug)])] : [],
  })),
  ...INITIAL_PRODUCTS.map((p) => {
    const seo = productSeo(p);
    const cat = SEO_PAGES.find((pg) => pg.name === p.category);
    return {
      file: `${productPath(p.id).slice(1)}.html`,
      urlPath: productPath(p.id),
      ...seo,
      image: p.imageURL,
      ld: [
        // No Offer/rating markup: prices and ratings here are samples, and Google penalises markup that doesn't match the store.
        { '@context': 'https://schema.org', '@type': 'Product', name: p.title, brand: { '@type': 'Brand', name: p.brand }, image: p.imageURL, description: p.description, category: p.category, sku: p.id, url: SITE + productPath(p.id) },
        crumbs(...(cat ? [[cat.name, pathFor(cat.slug)] as [string, string]] : []), [p.title, productPath(p.id)]),
      ],
    };
  }),
];
pages.forEach(render);
render({ file: '404.html', urlPath: null, title: 'Page not found | Skinora', description: home.description, noindex: true });

const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(
  path.join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    pages.map((p) => `  <url><loc>${SITE}${p.urlPath}</loc><lastmod>${today}</lastmod></url>`).join('\n') +
    `\n</urlset>\n`,
);
fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`seo-pages: ${pages.length} pages + 404, sitemap and robots.txt for ${SITE}`);
