# Telegram posting for SSEGU Work

The `Share SSEGU Work posts on Telegram` GitHub Actions workflow posts one eligible job at 06:00 EAT and one published Work article at 08:00 EAT each day. GitHub Actions cron runs in UTC, so the workflow uses 03:00 and 05:00 UTC. GitHub may start scheduled workflows a little after the requested time.

Before enabling it, add these repository secrets under **Settings → Secrets and variables → Actions**:

- `TELEGRAM_BOT_TOKEN`: the token from BotFather.
- `TELEGRAM_CHAT_ID`: the target channel or chat ID.

Add the bot to the channel as an administrator with permission to post. The workflow reads jobs from `src/data/snapshots/jobs.json` and published articles from `src/content/work-articles`. It ignores expired or permission-restricted jobs. Job links and article links point to the SSEGU Work site.

At 06:00 EAT, the workflow posts every newly collected eligible job as a **Fresh Opportunity**, then any not-yet-posted jobs expiring within the next seven days, then up to ten randomly selected, unposted, non-remote Uganda jobs from Work.co.ug. It keeps each job to one post across these groups and future runs. On the first run after this batch behavior is enabled, it records the existing inventory as a baseline to avoid flooding the channel with historical listings. Each job post uses the Work job sharing image (`/uploads/ssegu-work-share.png`) with its title, employer, location, a short summary and a link to the job page.

Article posts use each article's feature image, title, short summary and a link to the article page; they rotate through published Work articles and do not repeat the same article within 21 days. Posting history is stored in `.github/telegram-posting-state.json` and committed by the workflow, so the workflow needs repository `contents: write` permission.

Use **Actions → Share SSEGU Work posts on Telegram → Run workflow** to send a job, an article, or both manually.
