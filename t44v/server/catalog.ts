const runtimeProcess = (globalThis as typeof globalThis & { process?: { env?: Record<string, string | undefined> } }).process;
const SOURCE_ORIGIN = runtimeProcess?.env?.BROADCAST_SOURCE_ORIGIN || 'https://tvivu.com';

const BROWSER_HEADERS: Record<string, string> = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
};

const API_HEADERS: Record<string, string> = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'application/json, text/plain, */*',
  'Accept-Language': 'en-US,en;q=0.9',
  Origin: SOURCE_ORIGIN,
  'Sec-Fetch-Dest': 'empty',
  'Sec-Fetch-Mode': 'cors',
  'Sec-Fetch-Site': 'same-origin',
};

export interface ChannelItem {
  slug: string;
  name: string;
  glyph: string;
  countryCode: string;
  category?: string;
  programTitle?: string;
  rank?: number;
  accentColor?: string;
  countryName?: string;
  countrySlug?: string;
}

interface CuratedChannelSeed {
  id: string;
  name: string;
  url: string;
  category: string;
  color: string;
  countryCode: string;
  countryName: string;
  countrySlug: string;
  glyph: string;
}

const CURATED_CHANNELS: CuratedChannelSeed[] = [
  {
    id: 'citizentv',
    name: 'Citizen TV',
    url: 'https://live-onesignal.royalmedia.co.ke/live/jgB35emfPsiW5aFjKJjbjg.m3u8',
    category: 'News',
    color: 'e11d48',
    countryCode: 'KE',
    countryName: 'Kenya',
    countrySlug: 'kenya',
    glyph: 'news',
  },
  {
    id: 'salttv',
    name: 'Salt TV',
    url: 'https://live.salttelevision.com/hls/3/stream.m3u8',
    category: 'Entertainment',
    color: 'f59e0b',
    countryCode: 'UG',
    countryName: 'Uganda',
    countrySlug: 'uganda',
    glyph: 'series',
  },
  {
    id: 'sparktv',
    name: 'Spark TV',
    url: 'https://ams-2629.antmedia.cloud/LiveApp/streams/spark2026.m3u8',
    category: 'Entertainment',
    color: '8b5cf6',
    countryCode: 'UG',
    countryName: 'Uganda',
    countrySlug: 'uganda',
    glyph: 'series',
  },
  {
    id: 'bukedde1',
    name: 'Bukedde 1 TV',
    url: 'https://stream.hydeinnovations.com/bukedde1flussonic/tracks-v1a1/index.m3u8',
    category: 'News',
    color: '22c55e',
    countryCode: 'UG',
    countryName: 'Uganda',
    countrySlug: 'uganda',
    glyph: 'news',
  },
  {
    id: 'ntv',
    name: 'NTV Uganda',
    url: 'https://ams-2629.antmedia.cloud/LiveApp/streams/abul2026.m3u8',
    category: 'News',
    color: '3b82f6',
    countryCode: 'UG',
    countryName: 'Uganda',
    countrySlug: 'uganda',
    glyph: 'news',
  },
  {
    id: 'galaxytv',
    name: 'Galaxy TV',
    url: 'https://livestream.galaxytv.ug/jikonkone/playlist.m3u8',
    category: 'Entertainment',
    color: 'ec4899',
    countryCode: 'UG',
    countryName: 'Uganda',
    countrySlug: 'uganda',
    glyph: 'music',
  },
  {
    id: 'bukedde2',
    name: 'Bukedde 2 TV',
    url: 'https://stream.hydeinnovations.com/bukedde2flussonic/tracks-v1a1/mono.m3u8',
    category: 'Entertainment',
    color: '14b8a6',
    countryCode: 'UG',
    countryName: 'Uganda',
    countrySlug: 'uganda',
    glyph: 'series',
  },
  {
    id: 'sabcnews',
    name: 'SABC News',
    url: 'https://sabconetanw.cdn.mangomolo.com/news/smil:news.stream.smil/master.m3u8',
    category: 'News',
    color: 'ef4444',
    countryCode: 'ZA',
    countryName: 'South Africa',
    countrySlug: 'south-africa',
    glyph: 'news',
  },
  {
    id: 'capetowntv',
    name: 'Cape Town TV',
    url: 'https://cdn.freevisiontv.co.za/sttv/smil:ctv.stream.smil/playlist.m3u8',
    category: 'Community',
    color: 'f97316',
    countryCode: 'ZA',
    countryName: 'South Africa',
    countrySlug: 'south-africa',
    glyph: 'public',
  },
  {
    id: 'tshwanetv',
    name: 'Tshwane TV',
    url: 'https://cdn.freevisiontv.co.za/sttv/smil:tshwane.stream.smil/playlist.m3u8',
    category: 'Community',
    color: 'a855f7',
    countryCode: 'ZA',
    countryName: 'South Africa',
    countrySlug: 'south-africa',
    glyph: 'public',
  },
  {
    id: 'sowetotv',
    name: 'Soweto TV',
    url: 'https://cdn.freevisiontv.co.za/sttv/smil:soweto.stream.smil/playlist.m3u8',
    category: 'Community',
    color: '06b6d4',
    countryCode: 'ZA',
    countryName: 'South Africa',
    countrySlug: 'south-africa',
    glyph: 'public',
  },
  {
    id: 'nrgradio',
    name: 'NRG Radio UG',
    url: 'https://live2.tensila.com/nrg-radio-v-1.nrgug/hls/live/mystream.m3u8',
    category: 'Entertainment',
    color: '84cc16',
    countryCode: 'UG',
    countryName: 'Uganda',
    countrySlug: 'uganda',
    glyph: 'music',
  },
  {
    id: 'babatv',
    name: 'Baba TV',
    url: 'https://babatv.co.ug/live/ch04/index.m3u8',
    category: 'Entertainment',
    color: 'f43f5e',
    countryCode: 'UG',
    countryName: 'Uganda',
    countrySlug: 'uganda',
    glyph: 'series',
  },
  {
    id: 'sudantv',
    name: 'Sudan TV',
    url: 'https://cdn-globecast.akamaized.net/live/eds/sudan_tv/hls_roku/index.m3u8',
    category: 'News',
    color: 'eab308',
    countryCode: 'SD',
    countryName: 'Sudan',
    countrySlug: 'sudan',
    glyph: 'news',
  },
  {
    id: 'france24',
    name: 'France 24',
    url: 'https://a-cdn.klowdtv.com/live2/france24_720p/playlist.m3u8',
    category: 'News',
    color: '2563eb',
    countryCode: 'FR',
    countryName: 'France',
    countrySlug: 'france',
    glyph: 'news',
  },
  {
    id: 'fifaplus',
    name: 'FIFA+',
    url: 'https://a62dad94.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/UmFrdXRlblRWLWV1X0ZJRkFQbHVzRW5nbGlzaF9ITFM/playlist.m3u8',
    category: 'Sports',
    color: '16a34a',
    countryCode: 'INT',
    countryName: 'International',
    countrySlug: '',
    glyph: 'sports',
  },
  {
    id: 'dw',
    name: 'DW',
    url: 'https://dwamdstream102.akamaized.net/hls/live/2015525/dwstream102/stream04/streamPlaylist.m3u8',
    category: 'News',
    color: '0ea5e9',
    countryCode: 'DE',
    countryName: 'Germany',
    countrySlug: 'germany',
    glyph: 'news',
  },
  {
    id: 'ewtn',
    name: 'EWTN',
    url: 'https://cdn3.wowza.com/1/YW5wSWZiRGd2eFlU/bGV0aVBq/hls/live/playlist.m3u8',
    category: 'Faith',
    color: '7c3aed',
    countryCode: 'US',
    countryName: 'United States',
    countrySlug: 'united-states',
    glyph: 'culture',
  },
  {
    id: 'ebstv',
    name: 'EBS TV Ethiopia',
    url: 'https://rpn.bozztv.com/ebstv/ebstv/index.m3u8',
    category: 'News',
    color: 'd946ef',
    countryCode: 'ET',
    countryName: 'Ethiopia',
    countrySlug: 'ethiopia',
    glyph: 'news',
  },
];

const CURATED_BY_ID = new Map(CURATED_CHANNELS.map((c) => [c.id, c]));

function curatedToChannelItem(c: CuratedChannelSeed): ChannelItem {
  return {
    slug: c.id,
    name: c.name,
    glyph: c.glyph,
    countryCode: c.countryCode,
    category: c.category,
    accentColor: `#${c.color}`,
    countryName: c.countryName,
    countrySlug: c.countrySlug || undefined,
  };
}

export interface StreamSource {
  id: string;
  url: string;
  streamType: string;
  quality: string | null;
}

export interface CategoryInfo {
  slug: string;
  name: string;
  count: number;
}

export interface CountryInfo {
  slug: string;
  name: string;
  flag: string;
  count: number;
}

export interface ContinentGroup {
  code: string;
  name: string;
  slug: string;
  countries: CountryInfo[];
}

export interface LanguageInfo {
  code: string;
  name: string;
  slug: string;
  channelCount: number;
}

export interface ChannelDetail {
  channel: ChannelItem & {
    countrySlug?: string;
    countryName?: string;
  };
  streams: StreamSource[];
  related: ChannelItem[];
}

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry<unknown>>();
const SITEMAP_TTL_MS = 1000 * 60 * 30;
const PAGE_TTL_MS = 1000 * 60 * 10;
const DIRECTORY_TTL_MS = 1000 * 60 * 30;
const STREAM_TTL_MS = 1000 * 60 * 3;

function getCached<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.data as T;
}

function setCached<T>(key: string, data: T, ttlMs: number): T {
  cache.set(key, { data, expiresAt: Date.now() + ttlMs });
  return data;
}

function sanitizeText(value: string | undefined | null): string {
  if (!value) return '';
  return value.replace(/tvivu/gi, 'Ssegu TV').trim();
}

function extractRscPayload(html: string): string {
  const chunks: string[] = [];
  const regex = /self\.__next_f\.push\(\[1,"([\s\S]*?)"\]\)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    chunks.push(match[1]);
  }
  return chunks
    .join('')
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, '\\')
    .replace(/\\u0026/g, '&');
}

function slugToReadableName(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map((part) => {
      if (part.length <= 3 && /^[a-z]+$/.test(part)) {
        const upperWords = new Set(['tv', 'hd', 'uk', 'us', 'fr', 'de', 'it', 'es', 'gr', 'ar', 'br', 'ca', 'ug', 'ke', 'ng', 'za', 'au', 'nz', 'jp', 'kr', 'in', 'bbc', 'cnn', 'cbs', 'nbc', 'fox', 'abc', 'mtv', 'hbo', 'rt', 'dw']);
        if (upperWords.has(part)) return part.toUpperCase();
      }
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join(' ');
}

function extractChannelObjectsFromRsc(rsc: string): ChannelItem[] {
  const results: ChannelItem[] = [];
  const seen = new Set<string>();
  const objectRegex =
    /\{"slug":"([a-z0-9-]+)","name":"([^"]+)","glyph":"([^"]*)","countryCode":"([^"]*)"([^}]*)\}/g;

  let match: RegExpExecArray | null;
  while ((match = objectRegex.exec(rsc)) !== null) {
    const slug = match[1];
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);

    const extra = match[5] || '';
    const categoryMatch = extra.match(/"category":"([^"]+)"/);
    const titleMatch = extra.match(/"title":"([^"]+)"/);
    const rankMatch = extra.match(/"rank":(\d+)/);

    results.push({
      slug,
      name: sanitizeText(match[2]),
      glyph: match[3] || 'tv',
      countryCode: match[4] || '',
      category: categoryMatch ? sanitizeText(categoryMatch[1]) : undefined,
      programTitle: titleMatch ? sanitizeText(titleMatch[1]) : undefined,
      rank: rankMatch ? Number(rankMatch[1]) : undefined,
    });
  }
  return results;
}

function extractPaginationMeta(html: string, currentPage: number, itemCount: number): {
  totalPages: number;
  hasNext: boolean;
} {
  const pageMatches = [...html.matchAll(/[?&]page=(\d+)/g)].map((m) => Number(m[1]));
  const maxListed = pageMatches.length > 0 ? Math.max(...pageMatches) : currentPage;
  const hasNext = maxListed > currentPage || itemCount >= 60;
  return {
    totalPages: Math.max(maxListed, currentPage),
    hasNext,
  };
}

async function fetchHtml(path: string): Promise<string> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const res = await fetch(`${SOURCE_ORIGIN}${path}`, {
        headers: {
          ...BROWSER_HEADERS,
          Referer: `${SOURCE_ORIGIN}/live-tv`,
        },
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`Catalog upstream returned ${res.status}`);
      const html = await res.text();
      if (!html || html.length < 500) throw new Error('Catalog upstream returned an incomplete page');
      return html;
    } catch (error) {
      lastError = error;
      if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 350 * (attempt + 1)));
    } finally {
      clearTimeout(timeout);
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Catalog upstream unavailable');
}

export async function getAllChannelSlugs(): Promise<ChannelItem[]> {
  const cached = getCached<ChannelItem[]>('sitemap:channels');
  if (cached) return cached;

  const res = await fetch(`${SOURCE_ORIGIN}/sitemap/channels/0.xml`, {
    headers: BROWSER_HEADERS,
  });
  if (!res.ok) {
    throw new Error('Failed to load channel directory index');
  }
  const xml = await res.text();
  const items: ChannelItem[] = [];
  const regex = /\/watch\/([a-z0-9-]+)<\/loc>/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(xml)) !== null) {
    const slug = match[1];
    items.push({
      slug,
      name: slugToReadableName(slug),
      glyph: 'tv',
      countryCode: '',
    });
  }
  return setCached('sitemap:channels', items, SITEMAP_TTL_MS);
}

export function getCuratedChannels(): ChannelItem[] {
  return CURATED_CHANNELS.map(curatedToChannelItem);
}

export async function getAllIndexedChannels(): Promise<ChannelItem[]> {
  const curated = getCuratedChannels();
  const seen = new Set(curated.map((c) => c.slug));
  const indexed = await getAllChannelSlugs().catch(() => [] as ChannelItem[]);
  const merged = [...curated];
  for (const ch of indexed) {
    if (!seen.has(ch.slug)) {
      seen.add(ch.slug);
      merged.push(ch);
    }
  }
  return merged;
}

const KNOWN_CATEGORIES: CategoryInfo[] = [
  { slug: 'news', name: 'News', count: 0 },
  { slug: 'sports', name: 'Sports', count: 0 },
  { slug: 'movies', name: 'Movies', count: 0 },
  { slug: 'entertainment', name: 'Entertainment', count: 0 },
  { slug: 'general', name: 'General', count: 0 },
  { slug: 'music', name: 'Music', count: 0 },
  { slug: 'kids', name: 'Kids', count: 0 },
  { slug: 'series', name: 'Series', count: 0 },
  { slug: 'documentary', name: 'Documentary', count: 0 },
  { slug: 'lifestyle', name: 'Lifestyle', count: 0 },
  { slug: 'culture', name: 'Culture', count: 0 },
  { slug: 'education', name: 'Education', count: 0 },
  { slug: 'business', name: 'Business', count: 0 },
  { slug: 'comedy', name: 'Comedy', count: 0 },
  { slug: 'animation', name: 'Animation', count: 0 },
  { slug: 'family', name: 'Family', count: 0 },
  { slug: 'cooking', name: 'Cooking', count: 0 },
  { slug: 'travel', name: 'Travel', count: 0 },
  { slug: 'science', name: 'Science', count: 0 },
  { slug: 'classic', name: 'Classic', count: 0 },
  { slug: 'auto', name: 'Auto', count: 0 },
  { slug: 'outdoor', name: 'Outdoor', count: 0 },
  { slug: 'weather', name: 'Weather', count: 0 },
  { slug: 'religious', name: 'Religious', count: 0 },
  { slug: 'public', name: 'Public', count: 0 },
  { slug: 'legislative', name: 'Legislative', count: 0 },
  { slug: 'relax', name: 'Relax', count: 0 },
  { slug: 'shop', name: 'Shop', count: 0 },
  { slug: 'interactive', name: 'Interactive', count: 0 },
  { slug: 'community', name: 'Community', count: 3 },
  { slug: 'faith', name: 'Faith', count: 1 },
];

export async function getDirectories(): Promise<{
  categories: CategoryInfo[];
  continents: ContinentGroup[];
  languages: LanguageInfo[];
}> {
  const cached = getCached<{
    categories: CategoryInfo[];
    continents: ContinentGroup[];
    languages: LanguageInfo[];
  }>('directories:all');
  if (cached) return cached;

  const [catHtml, ctryHtml, langHtml] = await Promise.all([
    fetchHtml('/tv-by-category').catch(() => ''),
    fetchHtml('/tv-by-country').catch(() => ''),
    fetchHtml('/tv-by-language').catch(() => ''),
  ]);

  // Parse categories with counts if available
  const catRsc = extractRscPayload(catHtml);
  const categories: CategoryInfo[] = KNOWN_CATEGORIES.map((cat) => {
    const pattern = new RegExp(
      `href":"/tv-by-category/${cat.slug}".{0,1200}?"children":\\[?"?(\\d[\\d,]*)`,
      's'
    );
    const m = catRsc.match(pattern);
    const count = m ? Number(m[1].replace(/,/g, '')) : 0;
    return { ...cat, count };
  });

  // Parse continents & countries
  let continents: ContinentGroup[] = [];
  const ctryRsc = extractRscPayload(ctryHtml);
  const contMarker = ctryRsc.indexOf('"continents":[');
  if (contMarker !== -1) {
    const slice = ctryRsc.slice(contMarker + '"continents":'.length);
    const bracketEnd = findMatchingBracket(slice);
    if (bracketEnd > 0) {
      try {
        continents = JSON.parse(slice.slice(0, bracketEnd)) as ContinentGroup[];
      } catch {
        continents = [];
      }
    }
  }
  if (continents.length === 0) {
    // Fallback regex extraction for continent JSON objects
    const fallbackMatches = [...ctryRsc.matchAll(/\{"code":"([A-Z]{2})","name":"([^"]+)","slug":"([^"]+)","countries":(\[[^\]]+\])\}/g)];
    if (fallbackMatches.length > 0) {
      continents = fallbackMatches.map((m) => ({
        code: m[1],
        name: m[2],
        slug: m[3],
        countries: JSON.parse(m[4]) as CountryInfo[],
      }));
    }
  }

  // Parse languages
  let languages: LanguageInfo[] = [];
  const langRsc = extractRscPayload(langHtml);
  const langMarker = langRsc.indexOf('"languages":[');
  if (langMarker !== -1) {
    const slice = langRsc.slice(langMarker + '"languages":'.length);
    const bracketEnd = findMatchingBracket(slice);
    if (bracketEnd > 0) {
      try {
        languages = JSON.parse(slice.slice(0, bracketEnd)) as LanguageInfo[];
      } catch {
        languages = [];
      }
    }
  }

  const result = { categories, continents, languages };
  return setCached('directories:all', result, DIRECTORY_TTL_MS);
}

function findMatchingBracket(text: string): number {
  if (!text.startsWith('[')) return -1;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\') {
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;
    if (ch === '[') depth++;
    if (ch === ']') {
      depth--;
      if (depth === 0) return i + 1;
    }
  }
  return -1;
}

export async function getHomeFeed(): Promise<{
  featured: ChannelItem[];
  sections: { id: string; title: string; slug: string; channels: ChannelItem[] }[];
  stats: {
    totalChannels: number;
    totalCountries: number;
    totalCategories: number;
    totalLanguages: number;
  };
}> {
  const cached = getCached<{
    featured: ChannelItem[];
    sections: { id: string; title: string; slug: string; channels: ChannelItem[] }[];
    stats: {
      totalChannels: number;
      totalCountries: number;
      totalCategories: number;
      totalLanguages: number;
    };
  }>('home:feed');
  if (cached) return cached;

  const [liveHtml, newsPage, sportsPage, moviesPage, entertainmentPage, allSlugs, dirs] =
    await Promise.all([
      fetchHtml('/live-tv').catch(() => ''),
      browseCatalog({ mode: 'category', slug: 'news', page: 1 }).catch(() => ({
        channels: [] as ChannelItem[],
      })),
      browseCatalog({ mode: 'category', slug: 'sports', page: 1 }).catch(() => ({
        channels: [] as ChannelItem[],
      })),
      browseCatalog({ mode: 'category', slug: 'movies', page: 1 }).catch(() => ({
        channels: [] as ChannelItem[],
      })),
      browseCatalog({ mode: 'category', slug: 'entertainment', page: 1 }).catch(() => ({
        channels: [] as ChannelItem[],
      })),
      getAllChannelSlugs().catch(() => [] as ChannelItem[]),
      getDirectories().catch(() => ({
        categories: KNOWN_CATEGORIES,
        continents: [] as ContinentGroup[],
        languages: [] as LanguageInfo[],
      })),
    ]);

  const liveRsc = extractRscPayload(liveHtml);
  const liveChannels = extractChannelObjectsFromRsc(liveRsc);

  const curatedItems = CURATED_CHANNELS.map(curatedToChannelItem);
  const featured = [...curatedItems, ...liveChannels].slice(0, 24);
  const sections = [
    {
      id: 'ssegu-picks',
      title: 'Featured Channels',
      slug: 'all',
      channels: curatedItems,
    },
    {
      id: 'popular',
      title: 'Global Live Broadcasts',
      slug: 'live',
      channels: liveChannels.slice(0, 24),
    },
    {
      id: 'news',
      title: 'World News & Live Desks',
      slug: 'news',
      channels: newsPage.channels.slice(0, 18),
    },
    {
      id: 'sports',
      title: 'Live Sports & Networks',
      slug: 'sports',
      channels: sportsPage.channels.slice(0, 18),
    },
    {
      id: 'movies',
      title: 'Cinema & Movie Channels',
      slug: 'movies',
      channels: moviesPage.channels.slice(0, 18),
    },
    {
      id: 'entertainment',
      title: 'Entertainment & Series',
      slug: 'entertainment',
      channels: entertainmentPage.channels.slice(0, 18),
    },
  ].filter((s) => s.channels.length > 0);

  const totalCountries = dirs.continents.reduce((acc, c) => acc + c.countries.length, 0);

  const result = {
    featured,
    sections,
    stats: {
      totalChannels: allSlugs.length || 13700,
      totalCountries: totalCountries || 179,
      totalCategories: dirs.categories.length || 29,
      totalLanguages: dirs.languages.length || 124,
    },
  };

  return setCached('home:feed', result, PAGE_TTL_MS);
}

export async function browseCatalog(params: {
  mode: string;
  slug?: string;
  page?: number;
}): Promise<{
  channels: ChannelItem[];
  page: number;
  totalPages: number;
  hasNext: boolean;
  totalItems?: number;
}> {
  const page = Math.max(1, params.page || 1);
  const mode = params.mode || 'live';
  const slug = (params.slug || '').replace(/[^a-z0-9-]/gi, '').toLowerCase();

  if (mode === 'all') {
    const curatedItems = CURATED_CHANNELS.map(curatedToChannelItem);
    const curatedSlugs = new Set(curatedItems.map((c) => c.slug));
    const allSlugs = [
      ...curatedItems,
      ...(await getAllChannelSlugs()).filter((c) => !curatedSlugs.has(c.slug)),
    ];
    const pageSize = 60;
    const totalPages = Math.max(1, Math.ceil(allSlugs.length / pageSize));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * pageSize;
    return {
      channels: allSlugs.slice(start, start + pageSize),
      page: safePage,
      totalPages,
      hasNext: safePage < totalPages,
      totalItems: allSlugs.length,
    };
  }

  // Handle custom category slugs not hosted upstream (community, faith)
  if (mode === 'category' && (slug === 'community' || slug === 'faith')) {
    const matched = CURATED_CHANNELS.filter(
      (c) => c.category.toLowerCase() === slug
    ).map(curatedToChannelItem);
    return {
      channels: matched,
      page: 1,
      totalPages: 1,
      hasNext: false,
      totalItems: matched.length,
    };
  }

  const cacheKey = `browse:${mode}:${slug}:${page}`;
  const cached = getCached<{
    channels: ChannelItem[];
    page: number;
    totalPages: number;
    hasNext: boolean;
  }>(cacheKey);
  if (cached) return cached;

  let path = '/live-tv';
  if (mode === 'trending') {
    path = page > 1 ? `/trending-tv?page=${page}` : '/trending-tv';
  } else if (mode === 'new') {
    path = page > 1 ? `/new-channels?page=${page}` : '/new-channels';
  } else if (mode === 'category' && slug) {
    path = page > 1 ? `/tv-by-category/${slug}?page=${page}` : `/tv-by-category/${slug}`;
  } else if (mode === 'country' && slug) {
    path = page > 1 ? `/tv-by-country/${slug}?page=${page}` : `/tv-by-country/${slug}`;
  } else if (mode === 'language' && slug) {
    path = page > 1 ? `/tv-by-language/${slug}?page=${page}` : `/tv-by-language/${slug}`;
  }

  const html = await fetchHtml(path);
  const rsc = extractRscPayload(html);
  let channels = extractChannelObjectsFromRsc(rsc);
  const { totalPages, hasNext } = extractPaginationMeta(html, page, channels.length);

  if (page === 1) {
    let curatedMatches: ChannelItem[] = [];
    if (mode === 'category' && slug) {
      curatedMatches = CURATED_CHANNELS.filter(
        (c) => c.category.toLowerCase() === slug
      ).map(curatedToChannelItem);
    } else if (mode === 'country' && slug) {
      curatedMatches = CURATED_CHANNELS.filter(
        (c) => c.countrySlug === slug
      ).map(curatedToChannelItem);
    }
    if (curatedMatches.length > 0) {
      const curatedNames = new Set(curatedMatches.map((c) => c.name.toLowerCase()));
      channels = [
        ...curatedMatches,
        ...channels.filter((c) => !curatedNames.has(c.name.toLowerCase())),
      ];
    }
  }

  const result = {
    channels,
    page,
    totalPages,
    hasNext,
  };
  return setCached(cacheKey, result, PAGE_TTL_MS);
}

export async function searchChannels(query: string): Promise<{
  channels: ChannelItem[];
  countries: CountryInfo[];
  categories: CategoryInfo[];
}> {
  const cleanQ = query.trim().slice(0, 80);
  if (!cleanQ) {
    return { channels: [], countries: [], categories: [] };
  }

  const cacheKey = `search:${cleanQ.toLowerCase()}`;
  const cached = getCached<{
    channels: ChannelItem[];
    countries: CountryInfo[];
    categories: CategoryInfo[];
  }>(cacheKey);
  if (cached) return cached;

  let upstreamChannels: ChannelItem[] = [];
  let upstreamCountries: CountryInfo[] = [];
  let upstreamCategories: CategoryInfo[] = [];

  try {
    const res = await fetch(
      `${SOURCE_ORIGIN}/api/search/suggest?q=${encodeURIComponent(cleanQ)}`,
      {
        headers: {
          ...API_HEADERS,
          Referer: `${SOURCE_ORIGIN}/live-tv`,
        },
      }
    );
    if (res.ok) {
      const data = (await res.json()) as {
        channels?: Array<{
          slug: string;
          name: string;
          glyph?: string;
          countryCode?: string;
          category?: string;
        }>;
        countries?: CountryInfo[];
        categories?: CategoryInfo[];
      };
      upstreamChannels = (data.channels || []).map((ch) => ({
        slug: ch.slug,
        name: sanitizeText(ch.name),
        glyph: ch.glyph || 'tv',
        countryCode: ch.countryCode || '',
        category: ch.category ? sanitizeText(ch.category) : undefined,
      }));
      upstreamCountries = data.countries || [];
      upstreamCategories = data.categories || [];
    }
  } catch {
    // Fall through to full directory index search
  }

  // Augment with full 13,735-channel index so broad queries return deep results
  const allSlugs = await getAllChannelSlugs().catch(() => [] as ChannelItem[]);
  const qLower = cleanQ.toLowerCase();
  const curatedMatches = CURATED_CHANNELS.filter(
    (c) =>
      c.name.toLowerCase().includes(qLower) ||
      c.id.includes(qLower) ||
      c.category.toLowerCase().includes(qLower) ||
      c.countryName.toLowerCase().includes(qLower)
  ).map(curatedToChannelItem);

  const seen = new Set<string>([
    ...curatedMatches.map((c) => c.slug),
    ...upstreamChannels.map((c) => c.slug),
  ]);
  const dedupedUpstream = upstreamChannels.filter(
    (c) => !curatedMatches.some((m) => m.name.toLowerCase() === c.name.toLowerCase())
  );
  const localMatches: ChannelItem[] = [];

  for (const item of allSlugs) {
    if (seen.has(item.slug)) continue;
    if (
      item.name.toLowerCase().includes(qLower) ||
      item.slug.includes(qLower.replace(/\s+/g, '-'))
    ) {
      localMatches.push(item);
      seen.add(item.slug);
      if (localMatches.length >= 48) break;
    }
  }

  const dirs = await getDirectories().catch(() => null);
  if (dirs) {
    if (upstreamCountries.length === 0) {
      upstreamCountries = dirs.continents
        .flatMap((c) => c.countries)
        .filter((c) => c.name.toLowerCase().includes(qLower))
        .slice(0, 8);
    }
    if (upstreamCategories.length === 0) {
      upstreamCategories = dirs.categories
        .filter((c) => c.name.toLowerCase().includes(qLower))
        .slice(0, 8);
    }
  }

  const result = {
    channels: [...curatedMatches, ...dedupedUpstream, ...localMatches].slice(0, 60),
    countries: upstreamCountries,
    categories: upstreamCategories,
  };
  return setCached(cacheKey, result, PAGE_TTL_MS);
}

function decodeStreamUrl(rawUrl: string): string | null {
  if (!rawUrl) return null;
  let decoded = rawUrl;
  if (rawUrl.startsWith('~')) {
    try {
      decoded = Buffer.from(rawUrl.slice(1), 'base64').toString('utf8');
    } catch {
      return null;
    }
  }
  try {
    const parsed = new URL(decoded);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (parsed.hostname.toLowerCase().includes('tvivu')) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export async function getChannelDetail(slug: string): Promise<ChannelDetail> {
  const cleanSlug = slug.replace(/[^a-z0-9-]/gi, '').toLowerCase();
  if (!cleanSlug) {
    throw new Error('Invalid channel identifier');
  }

  const curated = CURATED_BY_ID.get(cleanSlug);
  if (curated) {
    const channel = curatedToChannelItem(curated);
    const related = CURATED_CHANNELS.filter((c) => c.id !== curated.id).map(
      curatedToChannelItem
    );
    return {
      channel,
      streams: [
        {
          id: `${curated.id}-primary`,
          url: curated.url,
          streamType: 'hls',
          quality: 'HD',
        },
      ],
      related,
    };
  }

  const cacheKey = `channel:${cleanSlug}`;
  const cached = getCached<ChannelDetail>(cacheKey);
  if (cached) return cached;

  const [streamsRes, watchHtml] = await Promise.all([
    fetch(`${SOURCE_ORIGIN}/api/channels/${encodeURIComponent(cleanSlug)}/streams`, {
      headers: {
        ...API_HEADERS,
        Referer: `${SOURCE_ORIGIN}/watch/${encodeURIComponent(cleanSlug)}`,
      },
    }),
    fetchHtml(`/watch/${encodeURIComponent(cleanSlug)}`).catch(() => ''),
  ]);

  let channelMeta: ChannelDetail['channel'] = {
    slug: cleanSlug,
    name: slugToReadableName(cleanSlug),
    glyph: 'tv',
    countryCode: '',
  };
  let decodedStreams: StreamSource[] = [];

  if (streamsRes.ok) {
    const streamJson = (await streamsRes.json()) as {
      ok?: boolean;
      slug?: string;
      name?: string;
      glyph?: string;
      countryCode?: string;
      countrySlug?: string;
      countryName?: string;
      streams?: Array<{
        id?: string;
        url?: string;
        streamType?: string;
        quality?: string | null;
        neverOk?: boolean;
      }>;
    };

    channelMeta = {
      slug: streamJson.slug || cleanSlug,
      name: sanitizeText(streamJson.name) || slugToReadableName(cleanSlug),
      glyph: streamJson.glyph || 'tv',
      countryCode: streamJson.countryCode || '',
      countrySlug: streamJson.countrySlug,
      countryName: sanitizeText(streamJson.countryName),
    };

    const seenUrls = new Set<string>();
    const rawList = streamJson.streams || [];
    for (const st of rawList) {
      if (st.neverOk) continue;
      if (!st.url) continue;
      const resolvedUrl = decodeStreamUrl(st.url);
      if (!resolvedUrl || seenUrls.has(resolvedUrl)) continue;
      seenUrls.add(resolvedUrl);
      decodedStreams.push({
        id: st.id || `stream-${decodedStreams.length + 1}`,
        url: resolvedUrl,
        streamType: st.streamType || 'hls',
        quality: st.quality || null,
      });
    }

    // Prioritize direct broadcaster HLS endpoints before generic relay domains
    decodedStreams.sort((a, b) => {
      const aRelay = a.url.includes('pxfy.dev') ? 1 : 0;
      const bRelay = b.url.includes('pxfy.dev') ? 1 : 0;
      if (aRelay !== bRelay) return aRelay - bRelay;
      const a1080 = a.quality === '1080p' ? 0 : 1;
      const b1080 = b.quality === '1080p' ? 0 : 1;
      return a1080 - b1080;
    });
  }

  let related: ChannelItem[] = [];
  if (watchHtml) {
    const rsc = extractRscPayload(watchHtml);
    const extracted = extractChannelObjectsFromRsc(rsc);
    const current = extracted.find((c) => c.slug === cleanSlug);
    if (current?.category) {
      channelMeta.category = current.category;
    }
    related = extracted.filter((c) => c.slug !== cleanSlug).slice(0, 18);
  }

  const detail: ChannelDetail = {
    channel: channelMeta,
    streams: decodedStreams,
    related,
  };

  return setCached(cacheKey, detail, STREAM_TTL_MS);
}

export async function getSurpriseChannel(): Promise<ChannelItem> {
  const home = await getHomeFeed();
  const pool = [
    ...home.featured,
    ...home.sections.flatMap((s) => s.channels),
  ];
  if (pool.length === 0) {
    return {
      slug: 'cnn-us',
      name: 'CNN',
      glyph: 'news',
      countryCode: 'US',
      category: 'News',
    };
  }
  const pick = pool[Math.floor(Math.random() * pool.length)];
  return pick;
}
