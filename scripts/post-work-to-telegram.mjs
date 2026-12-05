import { readFile, readdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { parse as parseYaml } from 'yaml';

const kind = process.argv[2];
if (!['jobs', 'articles'].includes(kind)) {
  throw new Error('Usage: node scripts/post-work-to-telegram.mjs <jobs|articles>');
}

const token = process.env.TELEGRAM_BOT_TOKEN;
const chatId = process.env.TELEGRAM_CHAT_ID;
if (!token || !chatId) {
  throw new Error('TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID must be configured.');
}

const root = process.cwd();
const publicSiteOrigin = 'https://ssegu.com';
const statePath = join(root, '.github', 'telegram-posting-state.json');
const state = existsSync(statePath)
  ? JSON.parse(await readFile(statePath, 'utf8'))
  : { version: 1, postedJobs: [], articleHistory: [], lastArticleSlug: null };
state.postedJobs ??= [];
state.knownJobUrls ??= [];
state.articleHistory ??= [];
state.lastArticleSlug ??= null;

function kampalaDate() {
  return kampalaDateFor(new Date());
}

function kampalaDateFor(date) {
  const dateValue = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(dateValue.valueOf())) return null;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Kampala',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(dateValue);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

const today = kampalaDate();
const [todayYear, todayMonth, todayDay] = today.split('-').map(Number);
const expiringThroughParts = new Date(
  Date.UTC(todayYear, todayMonth - 1, todayDay + 7),
);
const expiringThrough = expiringThroughParts.toISOString().slice(0, 10);

function htmlToText(value = '') {
  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function publicJobUrl(slug) {
  return `${publicSiteOrigin}/work/jobs/${encodeURIComponent(slug)}/`;
}

async function sendTelegram(method, payload) {
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, ...payload }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.ok) {
    if (response.status === 401) {
      throw new Error(
        'Telegram rejected the bot token (401 Unauthorized). Replace the TELEGRAM_BOT_TOKEN repository secret with the current token from BotFather.',
      );
    }
    if (response.status === 400 && /chat not found/i.test(result.description ?? '')) {
      throw new Error(
        'Telegram cannot find this destination chat. Check TELEGRAM_CHAT_ID (a numeric chat ID or @username for a public channel), and ensure the bot has been added to the channel or group.',
      );
    }
    throw new Error(
      `Telegram sendMessage failed (${response.status}): ${result.description ?? 'unknown error'}`,
    );
  }
}

async function sendArticle(caption, imageUrl) {
  try {
    await sendTelegram('sendPhoto', { photo: imageUrl, caption });
  } catch (error) {
    if (!/failed to get HTTP URL content/i.test(error.message ?? '')) throw error;
    console.warn(
      `Telegram could not fetch article image; using the SSEGU Work fallback image instead: ${imageUrl}`,
    );
    await sendTelegram('sendPhoto', {
      photo: `${publicSiteOrigin}/uploads/ssegu-work-share.png`,
      caption,
    });
  }
}

async function saveState() {
  await writeFile(statePath, `${JSON.stringify(state, null, 2)}\n`);
}

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

let changed = false;

if (kind === 'jobs') {
  const jobsPath = join(root, 'src/data/snapshots/jobs.json');
  const records = JSON.parse(await readFile(jobsPath, 'utf8'));
  const alreadyPosted = new Set(state.postedJobs);
  const eligibleJobs = records.filter(
    (job) =>
      job.sourceEnabled &&
      job.status === 'active' &&
      job.permissionType !== 'permission_required' &&
      job.slug &&
      job.title &&
      job.employer &&
      job.location &&
      job.canonicalUrl &&
      (!job.deadlineAt || job.deadlineAt.slice(0, 10) >= today),
  );
  const knownJobUrls = new Set(state.knownJobUrls);

  // On rollout, treat the existing inventory as the baseline. This avoids
  // announcing the entire historical snapshot as newly collected jobs.
  if (state.jobBatchInitialized !== true) {
    for (const job of eligibleJobs) knownJobUrls.add(job.canonicalUrl);
    state.knownJobUrls = [...knownJobUrls];
    state.jobBatchInitialized = true;
    await saveState();
    console.log(`Initialized job-posting baseline with ${eligibleJobs.length} existing jobs.`);
  }

  const freshJobs = eligibleJobs
    .filter((job) => !knownJobUrls.has(job.canonicalUrl) && !alreadyPosted.has(job.canonicalUrl))
    .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''));
  const selectedUrls = new Set(freshJobs.map((job) => job.canonicalUrl));
  const expiringJobs = eligibleJobs
    .filter((job) => {
      const deadline = job.deadlineAt?.slice(0, 10);
      return (
        deadline &&
        deadline >= today &&
        deadline <= expiringThrough &&
        !alreadyPosted.has(job.canonicalUrl) &&
        !selectedUrls.has(job.canonicalUrl)
      );
    })
    .sort((a, b) => a.deadlineAt.localeCompare(b.deadlineAt));
  for (const job of expiringJobs) selectedUrls.add(job.canonicalUrl);

  const todaysStandardPosts = (state.jobHistory ?? []).filter(
    (entry) => entry.type === 'standard' && kampalaDateFor(entry.postedAt) === today,
  );
  const standardCapacity = Math.max(0, 30 - todaysStandardPosts.length);
  const standardCandidates = [
    ...freshJobs.map((job) => ({ job, label: '🆕 FRESH OPPORTUNITY' })),
    ...eligibleJobs
      .filter((job) => !alreadyPosted.has(job.canonicalUrl) && !selectedUrls.has(job.canonicalUrl))
      .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
      .map((job) => ({ job, label: '💼 JOB OPPORTUNITY' })),
  ];
  const isUgandaLocalJob = (job) =>
    job.country === 'UG' && job.workMode === 'on_site' && !/remote/i.test(job.location);
  const localCandidates = standardCandidates.filter(({ job }) => isUgandaLocalJob(job));
  const mixedCandidates = standardCandidates.filter(({ job }) => !isUgandaLocalJob(job));
  const prioritizedCandidates = [
    ...localCandidates.slice(0, 5),
    ...mixedCandidates,
    ...localCandidates.slice(5),
  ];
  const standardJobs = [];
  const standardSeen = new Set();
  for (const candidate of prioritizedCandidates) {
    if (standardSeen.has(candidate.job.canonicalUrl)) continue;
    standardSeen.add(candidate.job.canonicalUrl);
    if (standardJobs.length >= Math.min(10, standardCapacity)) break;
    standardJobs.push(candidate);
  }

  const groups = [
    { type: 'standard', jobs: standardJobs },
    { type: 'expiring', jobs: expiringJobs.map((job) => ({ job, label: '⏳ EXPIRING SOON' })) },
  ];
  let sentCount = 0;
  for (const group of groups) {
    for (const item of group.jobs) {
      if (sentCount) await wait(3_100);
      const { job, label } = item;
      const url = publicJobUrl(job.slug);
      const summary = htmlToText(job.permittedExcerpt ?? job.description ?? '').slice(0, 260);
      const caption = [
        label,
        `💼 ${job.title}`,
        `${job.employer} · ${job.location}`,
        summary,
        `View job on SSEGU Work: ${url}`,
      ]
        .filter(Boolean)
        .join('\n\n')
        .slice(0, 1024);
      await sendTelegram('sendPhoto', {
        photo: `${publicSiteOrigin}/uploads/ssegu-work-share.png`,
        caption,
      });
      alreadyPosted.add(job.canonicalUrl);
      state.jobHistory ??= [];
      state.jobHistory.push({
        url: job.canonicalUrl,
        type: group.type,
        postedAt: new Date().toISOString(),
      });
      state.postedJobs = [...alreadyPosted];
      await saveState();
      sentCount += 1;
      console.log(`Posted ${label}: ${job.slug}`);
    }
  }

  for (const job of eligibleJobs) knownJobUrls.add(job.canonicalUrl);
  state.knownJobUrls = [...knownJobUrls];
  await saveState();

  if (sentCount) {
    console.log(
      `Posted ${standardJobs.length} regular jobs and ${expiringJobs.length} expiring-soon jobs.`,
    );
  } else {
    console.log('No eligible unposted jobs found for today.');
  }
}

if (kind === 'articles') {
  const articleDirectory = join(root, 'src/content/work-articles');
  const names = (await readdir(articleDirectory)).filter((name) => name.endsWith('.md')).sort();
  const articles = [];
  for (const name of names) {
    const content = await readFile(join(articleDirectory, name), 'utf8');
    const match = content.match(/^---\s*\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
    if (!match) continue;
    const frontmatter = parseYaml(match[1]);
    if (frontmatter?.status !== 'published' || !frontmatter.slug || !frontmatter.title) continue;
    articles.push({
      slug: frontmatter.slug,
      title: htmlToText(frontmatter.title).replace(/\s*\|\s*SSEGU\s*$/i, ''),
      excerpt: htmlToText(frontmatter.metaDescription ?? frontmatter.excerpt ?? ''),
      image: frontmatter.image ?? '/uploads/article-technology.webp',
      categories: Array.isArray(frontmatter.categories) ? frontmatter.categories : [],
      publishedAt: String(frontmatter.publishedAt ?? ''),
    });
  }

  const cutoff = Date.now() - 21 * 24 * 60 * 60 * 1000;
  state.articleHistory = state.articleHistory.filter(
    (entry) => entry.slug && Date.parse(entry.postedAt) >= cutoff,
  );
  const recent = new Set(state.articleHistory.map((entry) => entry.slug));
  const todaysArticles = state.articleHistory.filter(
    (entry) => kampalaDateFor(entry.postedAt) === today,
  );
  const articleCapacity = Math.max(0, 30 - todaysArticles.length);
  const ordered = articles.sort(
    (a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.slug.localeCompare(b.slug),
  );
  const lastIndex = ordered.findIndex((article) => article.slug === state.lastArticleSlug);
  const rotated = [...ordered.slice(lastIndex + 1), ...ordered.slice(0, lastIndex + 1)];
  const unseen = rotated.filter((candidate) => !recent.has(candidate.slug));
  const selected = [];
  const seenCategories = new Set();
  while (selected.length < Math.min(10, articleCapacity) && unseen.length) {
    const index = unseen.findIndex((candidate) =>
      candidate.categories.every((category) => !seenCategories.has(category)),
    );
    const [article] = unseen.splice(index < 0 ? 0 : index, 1);
    selected.push(article);
    for (const category of article.categories) seenCategories.add(category);
  }

  for (const article of selected) {
    const url = `${publicSiteOrigin}/work/career-advice/${encodeURIComponent(article.slug)}/`;
    const caption = [
      `📚 ${article.title}`,
      article.excerpt.slice(0, 300),
      `Read the full article: ${url}`,
    ]
      .filter(Boolean)
      .join('\n\n')
      .slice(0, 1024);
    const imageUrl = new URL(article.image, `${publicSiteOrigin}/`).toString();
    await sendArticle(caption, imageUrl);
    state.articleHistory.push({ slug: article.slug, postedAt: new Date().toISOString() });
    state.lastArticleSlug = article.slug;
    // Keep history current during this batch so one article cannot be selected twice.
    if (!state.articleHistory.some((entry) => entry.slug === article.slug)) {
      state.articleHistory.push({ slug: article.slug, postedAt: new Date().toISOString() });
    }
    changed = true;
    console.log(`Posted work article: ${article.slug}`);
  }
  if (!selected.length)
    console.log('No work articles are eligible for rotation yet (21-day repeat interval).');
}

if (changed) {
  await saveState();
}
