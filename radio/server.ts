import express from 'express';
import dns from 'node:dns/promises';
import net from 'node:net';
import http from 'node:http';
import https from 'node:https';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { RadioStation, CountrySummary } from './src/types.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

const RADIO_BROWSER_MIRRORS = [
  'https://de1.api.radio-browser.info',
  'https://fi1.api.radio-browser.info',
  'https://at1.api.radio-browser.info',
];

const COUNTRY_NAME_MAP: Record<string, string> = {
  'The United States Of America': 'United States',
  'The United Kingdom Of Great Britain And Northern Ireland': 'United Kingdom',
  'The Russian Federation': 'Russia',
  'The Netherlands': 'Netherlands',
  'The Philippines': 'Philippines',
  'The United Arab Emirates': 'United Arab Emirates',
  'United Republic Of Tanzania': 'Tanzania',
  'The Democratic Republic Of The Congo': 'DR Congo',
  'The Republic Of Korea': 'South Korea',
  'Islamic Republic Of Iran': 'Iran',
  'Bolivarian Republic Of Venezuela': 'Venezuela',
  'Czechia': 'Czech Republic',
};

const EAST_AFRICA_CODES = new Set(['UG', 'KE', 'TZ', 'RW', 'BI', 'SS', 'ET', 'SO', 'ER', 'DJ']);
const AFRICA_CODES = new Set([
  'UG', 'KE', 'TZ', 'RW', 'BI', 'SS', 'ET', 'SO', 'ER', 'DJ',
  'NG', 'ZA', 'GH', 'EG', 'MA', 'DZ', 'TN', 'SN', 'CI', 'CM',
  'ZM', 'ZW', 'MW', 'MZ', 'BW', 'NA', 'AO', 'CD', 'CG', 'SD',
  'MU', 'MG', 'RE', 'SL', 'LR', 'GM', 'TG', 'BJ', 'BF', 'ML',
]);
const EUROPE_CODES = new Set([
  'GB', 'FR', 'DE', 'IT', 'ES', 'PT', 'NL', 'BE', 'CH', 'AT',
  'SE', 'NO', 'DK', 'FI', 'PL', 'GR', 'IE', 'RO', 'RU', 'UA',
  'CZ', 'HU', 'BG', 'HR', 'RS', 'SK', 'SI', 'TR',
]);
const AMERICAS_CODES = new Set([
  'US', 'CA', 'MX', 'BR', 'AR', 'CO', 'CL', 'PE', 'JM', 'BS',
  'BB', 'TT', 'DO', 'CU', 'PR', 'CR', 'PA', 'EC', 'VE', 'UY',
]);
const ASIA_CODES = new Set([
  'IN', 'CN', 'JP', 'KR', 'ID', 'PH', 'TH', 'VN', 'MY', 'SG',
  'PK', 'BD', 'LK', 'AU', 'NZ', 'AE', 'SA', 'IL', 'QA',
]);

function getRegion(code: string): string {
  const upper = code.toUpperCase();
  if (EAST_AFRICA_CODES.has(upper)) return 'East Africa';
  if (AFRICA_CODES.has(upper)) return 'Africa';
  if (EUROPE_CODES.has(upper)) return 'Europe';
  if (AMERICAS_CODES.has(upper)) return 'Americas';
  if (ASIA_CODES.has(upper)) return 'Asia & Pacific';
  return 'International';
}

function normalizeCountryName(rawName: string, code: string): string {
  if (COUNTRY_NAME_MAP[rawName]) return COUNTRY_NAME_MAP[rawName];
  if (code === 'TZ') return 'Tanzania';
  if (code === 'US') return 'United States';
  if (code === 'GB') return 'United Kingdom';
  if (code === 'AE') return 'United Arab Emirates';
  if (code === 'CD') return 'DR Congo';
  return rawName.replace(/^The\s+/i, '').trim();
}

// Reassign obviously misplaced stations from community directories into their real countries
function inferActualCountry(name: string, currentCountry: string, currentCode: string): { country: string; countryCode: string } {
  const lower = name.toLowerCase();

  if (lower.includes('jamaica')) return { country: 'Jamaica', countryCode: 'JM' };
  if (lower.includes('bahamas') || lower.includes('global fm bahamas')) return { country: 'Bahamas', countryCode: 'BS' };
  if (lower.includes('jakarta')) return { country: 'Indonesia', countryCode: 'ID' };
  if (lower.includes('east nigeria')) return { country: 'Nigeria', countryCode: 'NG' };
  if (lower.includes('chennai')) return { country: 'India', countryCode: 'IN' };
  if (lower.includes('canton news') || lower.includes('cgtn')) return { country: 'China', countryCode: 'CN' };
  if (lower.includes('dominican')) return { country: 'Dominican Republic', countryCode: 'DO' };
  if (lower.includes('dw news')) return { country: 'Germany', countryCode: 'DE' };
  if (lower.includes('rfi kiswahili')) return { country: 'France', countryCode: 'FR' };
  if (
    lower.includes('capital fm uk') ||
    lower.includes('manchester') ||
    lower.includes('lbc radio') ||
    lower.includes('sky news') ||
    lower.includes('talksport') ||
    lower.includes('talkradio') ||
    lower.includes('fun kids radio') ||
    lower.includes('heart xmas') ||
    lower.includes('smooth country') ||
    lower.includes('smooth radio') ||
    lower === 'smooth'
  ) {
    return { country: 'United Kingdom', countryCode: 'GB' };
  }
  if (
    lower.includes('lift worship us') ||
    lower.includes('cbs news') ||
    lower.includes('us local news') ||
    lower.includes('scripture for america') ||
    lower.includes('cbn christian')
  ) {
    return { country: 'United States', countryCode: 'US' };
  }
  if (lower.includes('east africa radio')) {
    return { country: 'Tanzania', countryCode: 'TZ' };
  }

  return {
    country: normalizeCountryName(currentCountry, currentCode),
    countryCode: currentCode.toUpperCase(),
  };
}

function isForeignMisfiledInUganda(name: string, url: string): boolean {
  const lower = name.toLowerCase();
  const nonUgIndicators = [
    '80\'s 90\'s old music',
    'christian music channel',
    'christmas choir',
    'old christmas hit',
    'jewish music channel',
    'joy hits channel',
    'country music',
    'music for kids',
    'son life tv',
    'sonlife broadcasting',
    'trace urban',
    'trace gospel',
    'free sports radio',
    'throwback radio',
    'toyal soul',
    'rafa  radio',
    'rafa radio',
  ];
  if (nonUgIndicators.some((k) => lower.includes(k))) return true;
  if (url.includes('torontocast.com') || url.includes('securenetsystems.net')) return true;
  return false;
}

const KNOWN_CITIES = [
  'Kampala', 'Mbarara', 'Gulu', 'Jinja', 'Arua', 'Soroti', 'Fort Portal',
  'Lira', 'Mbale', 'Hoima', 'Entebbe', 'Masaka', 'Kabale', 'Tororo', 'Kiboga',
  'Nairobi', 'Mombasa', 'Kisumu', 'Eldoret', 'Nakuru',
  'Dar es Salaam', 'Arusha', 'Mwanza', 'Dodoma', 'Zanzibar',
  'Kigali', 'Lagos', 'Abuja', 'Johannesburg', 'Cape Town', 'Accra',
  'London', 'Manchester', 'New York', 'Los Angeles', 'Kingston', 'Paris', 'Berlin',
];

function parseStationMetadata(raw: any): RadioStation | null {
  const streamUrl = (raw.url_resolved || raw.url || '').trim();
  if (!streamUrl || (!streamUrl.startsWith('http://') && !streamUrl.startsWith('https://'))) {
    return null;
  }

  const rawName = (raw.name || '').trim().replace(/\s+/g, ' ');
  if (!rawName) return null;

  const rawCode = (raw.countrycode || 'XX').toUpperCase();
  const rawCountry = raw.country || 'International';

  // Skip generic unattributed global noise when browsing Uganda specifically
  if (rawCode === 'UG' && isForeignMisfiledInUganda(rawName, streamUrl)) {
    return null;
  }

  const { country, countryCode } = inferActualCountry(rawName, rawCountry, rawCode);

  // Extract FM frequency if present (e.g. 96.3, 106.1, 88.2)
  const freqMatch = rawName.match(/\b(8[7-9]|9\d|10[0-8])(?:\.\d)?\b/);
  const hasFmContext = /\bFM\b/i.test(rawName) || /^\d{2,3}(?:\.\d)?\s/.test(rawName) || /\b\d{2,3}\.\d\b/.test(rawName);
  const frequency = freqMatch && hasFmContext ? `${freqMatch[0]} FM` : null;

  // Clean display name by removing noisy format suffixes like "(MP3)" or "(AAC)"
  let displayName = rawName
    .replace(/\s*\((MP3|AAC|AAC\+|OGG)\)\s*/gi, ' ')
    .replace(/\s*-\s*(MP3|AAC)\s*$/i, '')
    .trim();

  // Extract city if mentioned
  let city: string | null = null;
  for (const c of KNOWN_CITIES) {
    if (rawName.toLowerCase().includes(c.toLowerCase())) {
      city = c;
      break;
    }
  }
  if (!city && countryCode === 'UG' && !rawName.toLowerCase().includes('bbc')) {
    // Many Ugandan national stations broadcast out of Kampala unless marked otherwise
    if (raw.tags?.toLowerCase().includes('kampala')) city = 'Kampala';
  }

  const tags = (raw.tags || '')
    .split(',')
    .map((t: string) => t.trim())
    .filter((t: string) => t.length > 1 && t.length < 28 && !['ug', 'uganda', 'africa'].includes(t.toLowerCase()))
    .slice(0, 4)
    .map((t: string) => t.charAt(0).toUpperCase() + t.slice(1));

  if (tags.length === 0) {
    tags.push('Live Radio');
  }

  const language = (raw.language || '')
    .split(',')
    .map((l: string) => l.trim())
    .filter(Boolean)
    .map((l: string) => l.charAt(0).toUpperCase() + l.slice(1))
    .slice(0, 2)
    .join(', ') || (countryCode === 'UG' ? 'English, Luganda' : 'Broadcast');

  const slugBase = displayName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const shortId = (raw.stationuuid || '').slice(0, 6);
  const slug = `${slugBase || 'station'}-${shortId}`;

  return {
    id: raw.stationuuid,
    slug,
    name: rawName,
    displayName,
    frequency,
    city,
    country,
    countryCode,
    region: getRegion(countryCode),
    language,
    tags,
    codec: raw.codec && raw.codec !== 'UNKNOWN' ? raw.codec : 'MP3',
    bitrate: Number(raw.bitrate) > 0 ? Number(raw.bitrate) : 128,
    hls: Number(raw.hls) === 1 || streamUrl.toLowerCase().includes('.m3u8'),
    streamUrl,
    votes: Number(raw.votes) || 0,
    favicon: raw.favicon && raw.favicon.startsWith('https://') ? raw.favicon : null,
    homepage:
      raw.homepage && (raw.homepage.startsWith('http://') || raw.homepage.startsWith('https://'))
        ? raw.homepage
        : null,
  };
}

function deduplicateStations(stations: RadioStation[]): RadioStation[] {
  const seenStreams = new Set<string>();
  const seenNames = new Map<string, RadioStation>();

  const sorted = [...stations].sort((a, b) => {
    const scoreA = a.votes + (a.bitrate >= 128 ? 200 : 0) + (a.hls ? -50 : 50);
    const scoreB = b.votes + (b.bitrate >= 128 ? 200 : 0) + (b.hls ? -50 : 50);
    return scoreB - scoreA;
  });

  const result: RadioStation[] = [];
  for (const st of sorted) {
    const normUrl = st.streamUrl.replace(/\/+$/, '').toLowerCase();
    if (seenStreams.has(normUrl)) continue;

    const normTitle = st.displayName
      .toLowerCase()
      .replace(/\b(kampala|uganda|fm|radio|online)\b/g, '')
      .replace(/[^a-z0-9]/g, '');

    if (normTitle.length >= 4 && seenNames.has(`${st.countryCode}:${normTitle}`)) {
      continue;
    }

    seenStreams.add(normUrl);
    if (normTitle.length >= 4) {
      seenNames.set(`${st.countryCode}:${normTitle}`, st);
    }
    result.push(st);
  }

  return result;
}

async function fetchFromRadioBrowser(endpoint: string): Promise<any> {
  let lastErr: unknown;
  for (const mirror of RADIO_BROWSER_MIRRORS) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9000);
      const res = await fetch(`${mirror}${endpoint}`, {
        headers: {
          'User-Agent': 'SseguRadioDirectory/1.0',
          Accept: 'application/json',
        },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        return await res.json();
      }
      lastErr = new Error(`HTTP ${res.status} from ${mirror}`);
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('All radio directory mirrors unreachable');
}

// In-memory TTL cache
const CACHE_TTL_MS = 15 * 60 * 1000;
let countriesCache: { data: CountrySummary[]; expires: number } | null = null;
const countryStationsCache = new Map<string, { data: RadioStation[]; expires: number }>();
const stationIndex = new Map<string, RadioStation>();

function indexStations(stations: RadioStation[]) {
  for (const s of stations) {
    stationIndex.set(s.id, s);
    stationIndex.set(s.slug, s);
  }
}

async function getCountries(): Promise<CountrySummary[]> {
  if (countriesCache && countriesCache.expires > Date.now()) {
    return countriesCache.data;
  }

  const raw: any[] = await fetchFromRadioBrowser('/json/countries?order=stationcount&reverse=true');
  const merged = new Map<string, CountrySummary>();

  for (const item of raw) {
    const code = (item.iso_3166_1 || '').toUpperCase();
    const count = Number(item.stationcount) || 0;
    if (!code || code.length !== 2 || count < 1) continue;

    const name = normalizeCountryName(item.name || code, code);
    const existing = merged.get(code);
    if (existing) {
      existing.stationCount += count;
    } else {
      merged.set(code, {
        code,
        name,
        stationCount: count,
        region: getRegion(code),
      });
    }
  }

  // Ensure key East African countries are always present cleanly
  const requiredDefaults: Array<[string, string, number]> = [
    ['UG', 'Uganda', 140],
    ['KE', 'Kenya', 50],
    ['TZ', 'Tanzania', 35],
    ['RW', 'Rwanda', 20],
    ['NG', 'Nigeria', 80],
    ['ZA', 'South Africa', 120],
    ['GH', 'Ghana', 45],
    ['GB', 'United Kingdom', 1800],
    ['US', 'United States', 5000],
    ['JM', 'Jamaica', 30],
  ];
  for (const [code, name, fallbackCount] of requiredDefaults) {
    if (!merged.has(code)) {
      merged.set(code, { code, name, stationCount: fallbackCount, region: getRegion(code) });
    }
  }

  const list = Array.from(merged.values()).sort((a, b) => b.stationCount - a.stationCount);
  countriesCache = { data: list, expires: Date.now() + CACHE_TTL_MS };
  return list;
}

async function getStationsForCountry(countryCode: string): Promise<RadioStation[]> {
  const code = countryCode.toUpperCase();
  const cached = countryStationsCache.get(code);
  if (cached && cached.expires > Date.now()) {
    return cached.data;
  }

  const raw: any[] = await fetchFromRadioBrowser(
    `/json/stations/bycountrycodeexact/${encodeURIComponent(code)}?limit=250&hidebroken=true&order=votes&reverse=true`
  );

  const parsed: RadioStation[] = [];
  const reassigned: RadioStation[] = [];

  for (const item of raw) {
    const station = parseStationMetadata(item);
    if (!station) continue;
    if (station.countryCode === code) {
      parsed.push(station);
    } else {
      reassigned.push(station);
    }
  }

  const deduped = deduplicateStations(parsed);
  indexStations(deduped);
  indexStations(reassigned);

  countryStationsCache.set(code, { data: deduped, expires: Date.now() + CACHE_TTL_MS });
  return deduped;
}

async function getFeaturedCatalog(): Promise<RadioStation[]> {
  const codes = ['UG', 'KE', 'TZ', 'RW', 'NG', 'ZA', 'GB', 'US', 'JM'];
  const results = await Promise.allSettled(codes.map((c) => getStationsForCountry(c)));
  const combined: RadioStation[] = [];
  results.forEach((res, idx) => {
    if (res.status === 'fulfilled') {
      const cap = codes[idx] === 'UG' ? 80 : 12;
      combined.push(...res.value.slice(0, cap));
    }
  });
  return combined;
}

// Strict SSRF validation for stream proxying
function isPrivateOrReservedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80:')) return true;
    if (lower.startsWith('::ffff:')) {
      return isPrivateOrReservedIp(lower.replace('::ffff:', ''));
    }
    return false;
  }
  return true;
}

async function validatePublicUrl(rawUrl: string): Promise<URL> {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Invalid protocol');
  }
  const hostname = parsed.hostname;
  if (!hostname || hostname === 'localhost' || hostname.endsWith('.local')) {
    throw new Error('Disallowed host');
  }
  if (net.isIP(hostname)) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new Error('Disallowed IP address');
    }
    return parsed;
  }
  const addresses = await dns.lookup(hostname, { all: true });
  if (!addresses.length || addresses.some((a) => isPrivateOrReservedIp(a.address))) {
    throw new Error('Disallowed resolved IP');
  }
  return parsed;
}

function proxyAudioStream(
  targetUrl: URL,
  clientReq: express.Request,
  clientRes: express.Response,
  hops = 0
) {
  if (hops > 4) {
    if (!clientRes.headersSent) clientRes.status(502).end();
    return;
  }

  const transport = targetUrl.protocol === 'https:' ? https : http;
  const upstreamReq = transport.request(
    targetUrl,
    {
      method: 'GET',
      timeout: 12000,
      headers: {
        'User-Agent': 'SseguAudioPlayer/1.0',
        Accept: '*/*',
        'Icy-MetaData': '0',
      },
    },
    (upstreamRes) => {
      const status = upstreamRes.statusCode || 500;
      if (status >= 300 && status < 400 && upstreamRes.headers.location) {
        upstreamRes.resume();
        const nextHref = new URL(upstreamRes.headers.location, targetUrl).toString();
        validatePublicUrl(nextHref)
          .then((nextUrl) => proxyAudioStream(nextUrl, clientReq, clientRes, hops + 1))
          .catch(() => {
            if (!clientRes.headersSent) clientRes.status(400).end();
          });
        return;
      }

      if (status >= 400) {
        upstreamRes.resume();
        if (!clientRes.headersSent) clientRes.status(502).end();
        return;
      }

      const contentType = upstreamRes.headers['content-type'] || 'audio/mpeg';
      clientRes.setHeader('Content-Type', contentType);
      clientRes.setHeader('Cache-Control', 'no-store');
      clientRes.setHeader('Accept-Ranges', 'none');
      clientRes.status(200);

      upstreamRes.pipe(clientRes);
      clientReq.on('close', () => {
        upstreamRes.destroy();
        upstreamReq.destroy();
      });
    }
  );

  upstreamReq.on('timeout', () => {
    upstreamReq.destroy();
    if (!clientRes.headersSent) clientRes.status(504).end();
  });

  upstreamReq.on('error', () => {
    if (!clientRes.headersSent) clientRes.status(502).end();
  });

  upstreamReq.end();
}

async function startServer() {
  const app = express();

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/countries', async (_req, res) => {
    try {
      const countries = await getCountries();
      res.json({ countries });
    } catch (err) {
      res.status(502).json({ error: 'Unable to load country directory.' });
    }
  });

  app.get('/api/stations', async (req, res) => {
    try {
      const country = typeof req.query.country === 'string' ? req.query.country.trim().toUpperCase() : '';
      const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
      const tag = typeof req.query.tag === 'string' ? req.query.tag.trim().toLowerCase() : '';

      let stations: RadioStation[];
      if (country && country !== 'ALL') {
        stations = await getStationsForCountry(country);
      } else {
        stations = await getFeaturedCatalog();
      }

      if (q) {
        if (country === 'ALL' || !country) {
          // Also search live across Radio Browser when searching globally
          try {
            const globalRaw: any[] = await fetchFromRadioBrowser(
              `/json/stations/search?name=${encodeURIComponent(q)}&limit=60&hidebroken=true&order=votes&reverse=true`
            );
            const parsedGlobal = globalRaw
              .map(parseStationMetadata)
              .filter((s): s is RadioStation => s !== null);
            indexStations(parsedGlobal);
            const existingIds = new Set(stations.map((s) => s.id));
            for (const g of parsedGlobal) {
              if (!existingIds.has(g.id)) stations.push(g);
            }
          } catch {
            // Fall back to local filter on featured catalog
          }
        }
        stations = stations.filter(
          (s) =>
            s.displayName.toLowerCase().includes(q) ||
            s.country.toLowerCase().includes(q) ||
            (s.city && s.city.toLowerCase().includes(q)) ||
            (s.frequency && s.frequency.toLowerCase().includes(q)) ||
            s.tags.some((t) => t.toLowerCase().includes(q))
        );
      }

      if (tag && tag !== 'all') {
        stations = stations.filter((s) => s.tags.some((t) => t.toLowerCase().includes(tag)));
      }

      res.json({ stations });
    } catch {
      res.status(502).json({ error: 'Unable to load radio stations.' });
    }
  });

  app.get('/api/stations/:idOrSlug', async (req, res) => {
    try {
      const key = req.params.idOrSlug;
      const countryHint = typeof req.query.country === 'string' ? req.query.country.trim().toUpperCase() : '';
      let station = stationIndex.get(key);

      if (!station && countryHint) {
        await getStationsForCountry(countryHint).catch(() => []);
        station = stationIndex.get(key);
      }

      if (!station) {
        const uuidMatch = key.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
        const lookupId = uuidMatch ? uuidMatch[0] : key;
        if (uuidMatch || key.length >= 32) {
          const raw: any[] = await fetchFromRadioBrowser(`/json/stations/byuuid/${encodeURIComponent(lookupId)}`);
          if (Array.isArray(raw) && raw[0]) {
            const parsed = parseStationMetadata(raw[0]);
            if (parsed) {
              station = parsed;
              indexStations([parsed]);
            }
          }
        } else {
          await getFeaturedCatalog();
          station = stationIndex.get(key);
        }
      }

      if (!station) {
        res.status(404).json({ error: 'Station not found.' });
        return;
      }

      const countryStations = await getStationsForCountry(station.countryCode).catch(() => []);
      const related = countryStations.filter((s) => s.id !== station!.id).slice(0, 8);

      res.json({ station, related });
    } catch {
      res.status(502).json({ error: 'Unable to load station details.' });
    }
  });

  app.get('/api/stream', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    if (!rawUrl) {
      res.status(400).json({ error: 'Missing stream URL.' });
      return;
    }

    try {
      const validatedUrl = await validatePublicUrl(rawUrl);
      proxyAudioStream(validatedUrl, req, res);
    } catch {
      res.status(400).json({ error: 'Invalid or disallowed stream URL.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ssegu server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
