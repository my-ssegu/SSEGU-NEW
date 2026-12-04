import { readFile, readdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { randomInt } from 'node:crypto';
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
const statePath = join(root, '.github', 'telegram-posting-state.json');
const state = existsSync(statePath)
  ? JSON.parse(await readFile(statePath, 'utf8'))
  : { version: 1, postedJobs: [], articleHistory: [], lastArticleSlug: null };
state.postedJobs ??= [];
state.knownJobUrls ??= [];
state.articleHistory ??= [];
state.lastArticleSlug ??= null;

function kampalaDate() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Kampala',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  return Object.fromEntries(parts.map(({ type, value }) => [type, value]));
}

const todayParts = kampalaDate();
const today = `${todayParts.year}-${todayParts.month}-${todayParts.day}`;
const expiringThroughParts = new Date(Date.UTC(+todayParts.year, +todayParts.month - 1, +todayParts.day + 7));
const expiringThrough = expiringThroughParts.toISOString().slice(0, 10);

function htmlToText(value = '') {
  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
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
      throw new Error('Telegram rejected the bot token (401 Unauthorized). Replace the TELEGRAM_BOT_TOKEN repository secret with the current token from BotFather.');
    }
    if (response.status === 400 && /chat not found/i.test(result.description ?? '')) {
      throw new Error('Telegram cannot find this destination chat. Check TELEGRAM_CHAT_ID (a numeric chat ID or @username for a public channel), and ensure the bot has been added to the channel or group.');
    }
    throw new Error(`Telegram sendMessage failed (${response.status}): ${result.description ?? 'unknown error'}`);
  }
}

async function saveState() {
  await writeFile(statePath, `${JSON.stringify(state, null, 2)}\n`);
}

function shuffle(values) {
  const shuffled = [...values];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swap = randomInt(index + 1);
    [shuffled[index], shuffled[swap]] = [shuffled[swap], shuffled[index]];
  }
  return shuffled;
}

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

let changed = false;

if (kind === 'jobs') {
  const jobsPath = join(root, 'src/data/snapshots/jobs.json');
  const records = JSON.parse(await readFile(jobsPath, 'utf8'));
  const alreadyPosted = new Set(state.postedJobs);
  const eligibleJobs = records.filter((job) =>
    job.sourceEnabled &&
    job.status === 'active' &&
    job.permissionType !== 'permission_required' &&
    job.slug && job.title && job.employer && job.location && job.canonicalUrl &&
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
      return deadline && deadline >= today && deadline <= expiringThrough &&
        !alreadyPosted.has(job.canonicalUrl) && !selectedUrls.has(job.canonicalUrl);
    })
    .sort((a, b) => a.deadlineAt.localeCompare(b.deadlineAt));
  for (const job of expiringJobs) selectedUrls.add(job.canonicalUrl);

  const localJobs = shuffle(eligibleJobs.filter((job) =>
    job.sourceId === 'workco-uganda' &&
    job.country === 'UG' &&
    !/remote/i.test(`${job.workMode ?? ''} ${job.location ?? ''}`) &&
    !alreadyPosted.has(job.canonicalUrl) &&
    !selectedUrls.has(job.canonicalUrl),
  )).slice(0, 10);

  const groups = [
    { label: '🆕 FRESH OPPORTUNITY', jobs: freshJobs },
    { label: '⏳ EXPIRING SOON', jobs: expiringJobs },
    { label: '🇺🇬 UGANDA LOCAL OPPORTUNITY · WORK.CO.UG', jobs: localJobs },
  ];
  let sentCount = 0;
  for (const group of groups) {
    for (const job of group.jobs) {
      if (sentCount) await wait(3_100);
      const url = `https://ssegu.com/work/jobs/${encodeURIComponent(job.slug)}/`;
      const summary = htmlToText(job.permittedExcerpt ?? job.description ?? '').slice(0, 260);
      const caption = [
        group.label,
        `💼 ${job.title}`,
        `${job.employer} · ${job.location}`,
        summary,
        `View job on SSEGU Work: ${url}`,
      ]
        .filter(Boolean)
        .join('\n\n')
        .slice(0, 1024);
      await sendTelegram('sendPhoto', {
        photo: 'https://ssegu.com/uploads/ssegu-work-share.png',
        caption,
      });
      alreadyPosted.add(job.canonicalUrl);
      state.postedJobs = [...alreadyPosted];
      await saveState();
      sentCount += 1;
      console.log(`Posted ${group.label}: ${job.slug}`);
    }
  }

  for (const job of eligibleJobs) knownJobUrls.add(job.canonicalUrl);
  state.knownJobUrls = [...knownJobUrls];
  await saveState();

  if (sentCount) {
    console.log(`Posted ${freshJobs.length} fresh, ${expiringJobs.length} expiring soon, and ${localJobs.length} randomly selected local Work.co.ug jobs.`);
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
      title: htmlToText(frontmatter.title),
      excerpt: htmlToText(frontmatter.metaDescription ?? frontmatter.excerpt ?? ''),
      image: frontmatter.image ?? '/uploads/article-technology.webp',
    });
  }

  const cutoff = Date.now() - 21 * 24 * 60 * 60 * 1000;
  state.articleHistory = state.articleHistory.filter(
    (entry) => entry.slug && Date.parse(entry.postedAt) >= cutoff,
  );
  const recent = new Set(state.articleHistory.map((entry) => entry.slug));
  const ordered = articles.sort((a, b) => a.slug.localeCompare(b.slug));
  const lastIndex = ordered.findIndex((article) => article.slug === state.lastArticleSlug);
  const rotated = [...ordered.slice(lastIndex + 1), ...ordered.slice(0, lastIndex + 1)];
  const article = rotated.find((candidate) => !recent.has(candidate.slug));

  if (article) {
    const url = `https://ssegu.com/work/career-advice/${encodeURIComponent(article.slug)}/`;
    const caption = [
      `📚 ${article.title}`,
      article.excerpt.slice(0, 300),
      `Read the full article: ${url}`,
    ]
      .filter(Boolean)
      .join('\n\n')
      .slice(0, 1024);
    const imageUrl = new URL(article.image, 'https://ssegu.com/').toString();
    await sendTelegram('sendPhoto', { photo: imageUrl, caption });
    state.articleHistory.push({ slug: article.slug, postedAt: new Date().toISOString() });
    state.lastArticleSlug = article.slug;
    changed = true;
    console.log(`Posted work article: ${article.slug}`);
  } else {
    console.log('No work article is eligible for rotation yet (21-day repeat interval).');
  }
}

if (changed) {
  await saveState();
}
