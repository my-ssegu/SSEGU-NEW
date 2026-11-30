import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  getAllIndexedChannels,
  getDirectories,
  getHomeFeed,
} from '../server/catalog.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function resolveBaseUrl(override?: string): string {
  // This app is deployed under the /tv/ subdirectory on the main domain.
  // Do not derive the public hostname from SITE_URL/APP_URL: those variables
  // have previously contained temporary preview hosts.
  const candidate = override || 'https://ssegu.com/tv';
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      const pathname = parsed.pathname.replace(/\\/+$/, '');
      const appPath = pathname === '/tv' || pathname.endsWith('/tv')
        ? pathname
        : `${pathname}/tv`;
      return `${parsed.origin}${appPath}`;
    }
  } catch {
    // Fall back to the canonical production URL for invalid overrides.
  }
  return 'https://ssegu.com/tv';
}

interface SitemapUrlEntry {
  loc: string;
  lastmod: string;
  changefreq: 'always' | 'hourly' | 'daily' | 'weekly';
  priority: string;
}

export async function generateSitemap(options?: {
  baseUrl?: string;
  outPath?: string;
}): Promise<{ totalUrls: number; channelCount: number; outPath: string }> {
  const baseUrl = resolveBaseUrl(options?.baseUrl);
  const outPath =
    options?.outPath || path.resolve(ROOT_DIR, 'public', 'sitemap.xml');
  const today = new Date().toISOString().split('T')[0];

  const [homeFeed, indexedChannels, directories] = await Promise.all([
    getHomeFeed().catch(() => null),
    getAllIndexedChannels(),
    getDirectories().catch(() => ({
      categories: [],
      continents: [],
      languages: [],
    })),
  ]);

  const seenLocs = new Set<string>();
  const entries: SitemapUrlEntry[] = [];

  const pushEntry = (
    pathname: string,
    changefreq: SitemapUrlEntry['changefreq'],
    priority: string
  ) => {
    const loc = `${baseUrl}${pathname}`;
    if (seenLocs.has(loc)) return;
    seenLocs.add(loc);
    entries.push({ loc, lastmod: today, changefreq, priority });
  };

  // Core application routes
  pushEntry('/', 'hourly', '1.0');
  pushEntry('/trending', 'hourly', '0.9');
  pushEntry('/countries', 'daily', '0.8');
  pushEntry('/categories', 'daily', '0.8');
  pushEntry('/languages', 'daily', '0.8');
  pushEntry('/multiview', 'weekly', '0.7');

  // Categories
  for (const cat of directories.categories) {
    if (!cat.slug) continue;
    pushEntry(`/category/${encodeURIComponent(cat.slug)}`, 'daily', '0.7');
  }

  // Countries
  for (const continent of directories.continents) {
    for (const country of continent.countries) {
      if (!country.slug) continue;
      pushEntry(`/country/${encodeURIComponent(country.slug)}`, 'daily', '0.7');
    }
  }

  // Languages
  for (const lang of directories.languages) {
    if (!lang.slug) continue;
    pushEntry(`/language/${encodeURIComponent(lang.slug)}`, 'daily', '0.6');
  }

  // Featured & home bootstrap channels first for higher priority
  const featuredSlugs = new Set<string>();
  if (homeFeed) {
    for (const ch of homeFeed.featured) {
      if (!ch.slug) continue;
      featuredSlugs.add(ch.slug);
      pushEntry(`/watch/${encodeURIComponent(ch.slug)}`, 'daily', '0.9');
    }
    for (const section of homeFeed.sections) {
      for (const ch of section.channels) {
        if (!ch.slug) continue;
        featuredSlugs.add(ch.slug);
        pushEntry(`/watch/${encodeURIComponent(ch.slug)}`, 'daily', '0.8');
      }
    }
  }

  // All indexed channels across the full catalog
  let channelCount = featuredSlugs.size;
  for (const channel of indexedChannels) {
    if (!channel.slug || featuredSlugs.has(channel.slug)) continue;
    channelCount++;
    pushEntry(`/watch/${encodeURIComponent(channel.slug)}`, 'weekly', '0.6');
  }

  const xmlLines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.map(
      (entry) =>
        `  <url><loc>${escapeXml(entry.loc)}</loc><lastmod>${entry.lastmod}</lastmod><changefreq>${entry.changefreq}</changefreq><priority>${entry.priority}</priority></url>`
    ),
    '</urlset>',
    '',
  ];

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, xmlLines.join('\n'), 'utf8');

  return {
    totalUrls: entries.length,
    channelCount,
    outPath,
  };
}

// Run directly when executed from CLI
const isDirectExecution =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectExecution) {
  generateSitemap()
    .then((res) => {
      console.log(
        `Generated ${res.outPath} with ${res.totalUrls} URLs (${res.channelCount} channels).`
      );
    })
    .catch((err) => {
      console.error('Failed to generate sitemap:', err);
      process.exit(1);
    });
}
