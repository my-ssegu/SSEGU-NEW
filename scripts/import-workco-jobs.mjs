import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const ORIGIN = 'https://work.co.ug';
const LIMIT = 50;
const SUMMARY_LIMIT = 500;
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const runFile = promisify(execFile);
const slugify = (value) => value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 64);
const cleanSummary = (value) => String(value ?? '')
  .replace(/<\/?(?:p|div|br|li|ul|ol|h[1-6])\b[^>]*>/gi, ' ')
  .replace(/<[^>]*>/g, ' ')
  .replace(/&nbsp;|&#160;/gi, ' ')
  .replace(/&amp;/gi, '&')
  .replace(/&quot;/gi, '"')
  .replace(/&#39;|&apos;/gi, "'")
  .replace(/&#(\d+);/g, (_, value) => String.fromCodePoint(Number(value)))
  .replace(/\s+/g, ' ')
  .trim()
  .slice(0, SUMMARY_LIMIT);

function dailyRandom(seedText) {
  let seed = createHash('sha256').update(seedText).digest().readUInt32LE(0);
  return () => {
    seed += 0x6d2b79f5;
    let value = seed;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle(values, seed) {
  const result = [...values];
  const random = dailyRandom(seed);
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

async function get(url) {
  const { stdout } = await runFile('curl', [
    '--fail', '--location', '--silent', '--show-error', '--max-time', '20',
    '--user-agent', 'SSEGU jobs index (+https://ssegu.ug/work/jobs)',
    '--header', 'Accept: text/html,application/xml', url,
  ], { encoding: 'utf8', maxBuffer: 2 * 1024 * 1024 });
  return stdout;
}

function extractPosting(html) {
  const match = html.match(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/i);
  if (!match) return undefined;
  let payload;
  // JSON.parse decodes JSON escape sequences safely; HTML decoding first can
  // turn escaped quotes in a description into invalid JSON.
  try { payload = JSON.parse(match[1]); } catch { return undefined; }
  const postings = Array.isArray(payload) ? payload : payload['@graph'] ?? [payload];
  return postings.find((item) => item?.['@type'] === 'JobPosting');
}

function classify(posting, url) {
  const location = posting.jobLocation?.[0]?.address ?? posting.jobLocation?.address ?? {};
  const locality = location.addressLocality ?? location.addressRegion ?? '';
  const country = location.addressCountry?.name ?? location.addressCountry ?? '';
  const countryCode = typeof country === 'string' ? country.toUpperCase() : '';
  const explicitRemote = /TELECOMMUTE/i.test(posting.jobLocationType ?? '') || Boolean(posting.applicantLocationRequirements);
  const explicitHybrid = /hybrid/i.test(posting.workHours ?? '') || /hybrid/i.test(posting.jobLocationType ?? '');
  const localUganda = ['UG', 'UGANDA'].includes(countryCode) || (!country && Boolean(locality));
  if (!localUganda && !explicitRemote) return undefined;
  const remote = explicitRemote;
  const workMode = remote ? 'remote' : explicitHybrid ? 'hybrid' : locality ? 'on_site' : 'unknown';
  const locationName = remote ? 'Remote (Uganda eligible)' : locality || 'Uganda';
  const employer = posting.hiringOrganization?.name ?? posting.identifier?.name;
  const title = posting.title?.trim();
  if (!title || !employer) return undefined;
  const deadline = posting.validThrough ? new Date(posting.validThrough) : undefined;
  if (deadline && !Number.isNaN(deadline.valueOf()) && deadline < new Date()) return undefined;
  const key = createHash('sha1').update(url).digest('hex').slice(0, 10);
  return {
    sourceEnabled: true,
    permissionType: 'redistribute_with_attribution',
    status: 'active',
    sourceId: 'workco-uganda',
    canonicalUrl: url,
    applicationUrl: url,
    slug: `workco-${slugify(title)}-${key}`,
    title,
    employer,
    location: locationName,
    country: String(country).toUpperCase() === 'UGANDA' ? 'UG' : String(country),
    category: posting.industry ?? 'Uganda jobs',
    employmentType: /intern/i.test(posting.employmentType ?? '') ? 'internship' : 'full_time',
    workMode,
    publishedAt: posting.datePosted ?? new Date().toISOString(),
    deadlineAt: deadline && !Number.isNaN(deadline.valueOf()) ? deadline.toISOString() : undefined,
    description: cleanSummary(posting.description),
    permittedExcerpt: cleanSummary(posting.description),
    sourceAttribution: 'Listing via Work.co.ug',
  };
}

// Sitemap is the URL index; read it once and request no more than 50 role pages,
// serially with a one-second gap. No detail page text is copied into our snapshot.
const sitemap = await get(`${ORIGIN}/sitemap.xml`);
const urls = [...sitemap.matchAll(/<loc>\s*(https:\/\/work\.co\.ug\/jobs\/[^<]+)\s*<\/loc>/gi)]
  .map((match) => match[1])
  // Current individual vacancy slugs end in a six-character reference; exclude
  // category and index pages such as /jobs/this-week and /jobs/kampala.
  .filter((url) => /\/jobs\/[^/]+-[a-f0-9]{6}$/i.test(new URL(url).pathname));
// Sitemap URLs are clustered by employer. Shuffle the full URL set with a
// deterministic daily seed so runs are repeatable but successive days sample
// different parts of that clustered catalogue.
const daySeed = new Date().toISOString().slice(0, 10);
const distinct = seededShuffle([...new Set(urls)], daySeed).slice(0, LIMIT);
const records = [];
for (const [index, url] of distinct.entries()) {
  if (index) await pause(1_000);
  const posting = extractPosting(await get(url));
  if (posting) {
    const record = classify(posting, url);
    if (record) records.push(record);
  }
}
if (!records.length) throw new Error('No valid Work.co.ug job postings found; existing snapshot preserved');
const local = records.filter((job) => job.workMode === 'on_site' && !/remote/i.test(job.location));
const hybrid = records.filter((job) => job.workMode === 'hybrid');
const remote = records.filter((job) => job.workMode === 'remote');
const other = records.filter((job) => !['on_site', 'hybrid', 'remote'].includes(job.workMode));
const orderedByPriority = [...local, ...hybrid, ...remote, ...other];
const employers = new Map();
for (const job of orderedByPriority) {
  const employerJobs = employers.get(job.employer) ?? [];
  employerJobs.push(job);
  employers.set(job.employer, employerJobs);
}
// Round-robin employer queues: first pass takes one role per employer before
// any employer receives a second slot, while preserving location priority.
const employerQueues = [...employers.values()];
const selected = [];
while (selected.length < LIMIT && employerQueues.some((queue) => queue.length)) {
  for (const queue of employerQueues) {
    const job = queue.shift();
    if (job) selected.push(job);
    if (selected.length === LIMIT) break;
  }
}
if (selected.length > LIMIT) throw new Error(`Work.co.ug cap exceeded: ${selected.length}`);
const output = 'src/data/snapshots/jobs.json';
let existing = [];
try {
  const data = JSON.parse(await readFile(output, 'utf8'));
  if (Array.isArray(data)) existing = data;
} catch {}
const otherSources = existing.filter((job) => job.sourceId !== 'workco-uganda' && job.status === 'active');
await writeFile(output, `${JSON.stringify([...otherSources, ...selected], null, 2)}\n`);
console.log(`Work.co.ug: ${urls.length} sitemap job URLs; fetched ${distinct.length}; accepted ${records.length}; published ${selected.length}/${LIMIT}; distinct employers ${employers.size}; on-site ${local.length}, hybrid ${hybrid.length}, remote ${remote.length}, other ${other.length}; descriptions capped at ${SUMMARY_LIMIT} characters; other-source rows retained ${otherSources.length}`);
