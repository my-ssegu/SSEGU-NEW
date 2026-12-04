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
const statePath = join(root, '.github', 'telegram-posting-state.json');
const state = existsSync(statePath)
  ? JSON.parse(await readFile(statePath, 'utf8'))
  : { version: 1, postedJobs: [], articleHistory: [], lastArticleSlug: null };
state.postedJobs ??= [];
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

async function sendMessage(text) {
  const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: false }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.ok) {
    if (response.status === 401) {
      throw new Error('Telegram rejected the bot token (401 Unauthorized). Replace the TELEGRAM_BOT_TOKEN repository secret with the current token from BotFather.');
    }
    throw new Error(`Telegram sendMessage failed (${response.status}): ${result.description ?? 'unknown error'}`);
  }
}

let changed = false;

if (kind === 'jobs') {
  const jobsPath = join(root, 'src/data/snapshots/jobs.json');
  const records = JSON.parse(await readFile(jobsPath, 'utf8'));
  const alreadyPosted = new Set(state.postedJobs);
  const candidates = records
    .filter((job) =>
      job.sourceEnabled &&
      job.status === 'active' &&
      job.permissionType !== 'permission_required' &&
      job.slug && job.title && job.employer && job.location && job.canonicalUrl &&
      (!job.deadlineAt || job.deadlineAt.slice(0, 10) >= today),
    )
    .filter((job) => !alreadyPosted.has(job.canonicalUrl))
    .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''));

  const job = candidates[0];
  if (job) {
    const url = `https://ssegu.com/work/jobs/${encodeURIComponent(job.slug)}/`;
    const message = [
      '💼 New job on SSEGU Work',
      '',
      job.title,
      `${job.employer} · ${job.location}`,
      '',
      `View details: ${url}`,
    ].join('\n');
    await sendMessage(message);
    state.postedJobs.push(job.canonicalUrl);
    changed = true;
    console.log(`Posted job: ${job.slug}`);
  } else {
    console.log('No eligible unposted jobs found.');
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
    const excerpt = article.excerpt ? `${article.excerpt.slice(0, 280)}${article.excerpt.length > 280 ? '…' : ''}\n\n` : '';
    const message = ['📚 From SSEGU Work', '', article.title, '', excerpt + `Read: ${url}`].join('\n');
    await sendMessage(message);
    state.articleHistory.push({ slug: article.slug, postedAt: new Date().toISOString() });
    state.lastArticleSlug = article.slug;
    changed = true;
    console.log(`Posted work article: ${article.slug}`);
  } else {
    console.log('No work article is eligible for rotation yet (21-day repeat interval).');
  }
}

if (changed) {
  await writeFile(statePath, `${JSON.stringify(state, null, 2)}\n`);
}
