import { readFile, writeFile } from 'node:fs/promises';

const source = 'docs/migration/phase-7/artifacts/redirects/dual-site-redirects.csv';
const target = 'public/_redirects';
const lines = (await readFile(source, 'utf8')).trim().split(/\r?\n/);
const rows = lines.slice(1).map((line) => line.split(','));

if (rows.some(([, , , , verified]) => verified !== 'true')) {
  throw new Error('Cannot generate deployment redirects from an unverified map');
}

const routeRules = [
  '/firimu /firimu/ 301',
  '/radio /radio/ 301',
  '/:year/:month/:slug.html /:slug/ 301',
  '/p/:slug.html /:slug/ 301',
  '/posts/:slug.html /:slug/ 301',
  '/tv/watch/* /tv/index.html 200',
  '/tv/country/* /tv/index.html 200',
  '/tv/category/* /tv/index.html 200',
  '/tv/language/* /tv/index.html 200',
  '/tv/trending* /tv/index.html 200',
  '/tv/countries* /tv/index.html 200',
  '/tv/categories* /tv/index.html 200',
  '/tv/languages* /tv/index.html 200',
  '/tv/multiview* /tv/index.html 200',
  '/tv/takedown* /tv/index.html 200',
  '/tv/contact* /tv/index.html 200',
  '/tv/privacy* /tv/index.html 200',
  '/tv/disclosure* /tv/index.html 200',
  '/tv/terms* /tv/index.html 200',
  '/firimu/* /firimu/index.html 200',
  '/radio/* /radio/index.html 200',
];

const output = [
  '# Generated from the reviewed Phase 8 redirect map.',
  '# Cloudflare Pages preserves query strings for these exact-path rules.',
  ...rows.map(([, oldUrl, newUrl, redirectType]) => `${oldUrl} ${newUrl} ${redirectType}`),
  '# Same-slug Blogger fallbacks; exact reviewed redirects above take precedence.',
  ...routeRules,
  '',
].join('\n');
await writeFile(target, output);
console.log(`Generated ${rows.length} exact redirect rules and Blogger fallbacks in ${target}`);
