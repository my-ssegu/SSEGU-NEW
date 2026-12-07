import { existsSync } from 'node:fs';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse as parseYaml } from 'yaml';

const token = process.env.TELEGRAM_BOT_TOKEN;
const chatId = process.env.TELEGRAM_CHAT_ID_2;
if (!token || !chatId) {
  throw new Error('TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID_2 must be configured.');
}

const root = process.cwd();
const siteOrigin = 'https://ssegu.com';
const statePath = join(root, '.github', 'telegram-posting-state.json');
const state = existsSync(statePath)
  ? JSON.parse(await readFile(statePath, 'utf8'))
  : { version: 1, postedJobs: [] };
state.mainArticleHistory ??= [];

const localDateParts = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Africa/Kampala',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
}).formatToParts(new Date());
const localDate = Object.fromEntries(localDateParts.map(({ type, value }) => [type, value]));
const recapWeek = Number(localDate.day) >= 22;
const POST_LIMIT = 2;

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

function parseArticle(contents, source) {
  if (!contents.startsWith('---')) return null;
  const end = contents.indexOf('\n---', 3);
  if (end < 0) return null;
  const data = parseYaml(contents.slice(4, end));
  if (data?.status !== 'published' || !data.slug || !data.title || !data.excerpt) return null;
  const image = String(data.image ?? data.imageFallback ?? '/uploads/article-ict.webp').replace(
    /&amp;/g,
    '&',
  );
  return {
    slug: String(data.slug),
    title: htmlToText(String(data.title)),
    excerpt: htmlToText(String(data.excerpt)),
    publishedAt: new Date(data.publishedAt).valueOf(),
    image: /^https?:\/\//i.test(image)
      ? image
      : `${siteOrigin}${image.startsWith('/') ? '' : '/'}${image}`,
    url: `${siteOrigin}/${encodeURIComponent(String(data.slug))}/`,
    source,
  };
}

const articleDirectory = join(root, 'src', 'content', 'articles');
const articles = [];
for (const file of (await readdir(articleDirectory)).filter((name) => name.endsWith('.md'))) {
  const article = parseArticle(await readFile(join(articleDirectory, file), 'utf8'), file);
  if (article && !Number.isNaN(article.publishedAt)) articles.push(article);
}
articles.sort((a, b) => b.publishedAt - a.publishedAt);

async function sendPhoto(photo, caption) {
  const response = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, photo, caption }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.ok) {
    if (response.status === 401)
      throw new Error('Telegram rejected TELEGRAM_BOT_TOKEN (401 Unauthorized).');
    if (response.status === 400 && /chat not found/i.test(result.description ?? '')) {
      throw new Error(
        'Telegram cannot find TELEGRAM_CHAT_ID_2. Add the bot as a channel administrator and verify its ID.',
      );
    }
    throw new Error(
      `Telegram sendPhoto failed (${response.status}): ${result.description ?? 'unknown error'}`,
    );
  }
}

function captionFor(article) {
  const link = `Read the full article: ${article.url}`;
  const title = article.title.slice(0, Math.max(1, 1024 - link.length - 12)).trimEnd();
  const prefix = `📰 ${title}\n\n`;
  const available = Math.max(0, 1024 - prefix.length - link.length - 4);
  const excerpt = article.excerpt.slice(0, available).trimEnd();
  return `${prefix}${excerpt}${article.excerpt.length > excerpt.length ? '…' : ''}\n\n${link}`;
}

const postedSlugs = new Set(state.mainArticleHistory.map((entry) => entry.slug));
const fresh = articles.filter((article) => !postedSlugs.has(article.slug));
const selected = [...fresh];

if (recapWeek && selected.length < POST_LIMIT) {
  const historyBySlug = new Map();
  for (const entry of state.mainArticleHistory) {
    if (!historyBySlug.has(entry.slug)) historyBySlug.set(entry.slug, entry);
  }
  const recapArticles = [...historyBySlug.values()]
    .map((entry) => ({ article: articles.find((item) => item.slug === entry.slug), entry }))
    .filter(({ article }) => article)
    .sort((a, b) =>
      (a.entry.lastRecapAt ?? a.entry.postedAt).localeCompare(
        b.entry.lastRecapAt ?? b.entry.postedAt,
      ),
    )
    .map(({ article }) => article);
  selected.push(...recapArticles.slice(0, POST_LIMIT - selected.length));
}
selected.splice(POST_LIMIT);

if (!selected.length) {
  console.log('No published main-site articles are available outside the 21-day repeat window.');
} else {
  for (const article of selected) {
    await sendPhoto(article.image, captionFor(article));
    const postedAt = new Date().toISOString();
    const previous = state.mainArticleHistory.find((entry) => entry.slug === article.slug);
    if (previous) previous.lastRecapAt = postedAt;
    else state.mainArticleHistory.push({ slug: article.slug, postedAt });
    await writeFile(statePath, `${JSON.stringify(state, null, 2)}\n`);
    console.log(`Posted main-site article: ${article.slug}`);
  }
  console.log(`Posted ${selected.length} main-site article(s)${recapWeek ? ' (recap week)' : ''}.`);
}
