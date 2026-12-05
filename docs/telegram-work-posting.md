# Telegram posting for SSEGU Work

The `Share SSEGU Work posts on Telegram` workflow has six daily posting slots. Jobs run at 06:00, 12:00 and 18:00 EAT; articles run at 08:00, 14:00 and 20:00 EAT. The content types never post at the same time. GitHub Actions cron uses UTC (jobs at 03:00, 09:00 and 15:00; articles at 05:00, 11:00 and 17:00 UTC); scheduled runs may start a little late.

Each job slot can publish up to ten regular jobs, for a maximum of 30 regular jobs per day across all three slots. The selection draws from all eligible active job sources and countries, prioritizes newly collected listings, and then fills from other available jobs. Expiring-soon jobs are a separate stream and do not use the regular-job quota. Jobs are not repeated after posting. Expiring jobs are posted once as they enter the seven-day deadline window.

Each article slot can publish up to ten published Work articles, with a maximum of 30 articles per day across all three slots. Selection favors newer articles while spreading posts across available categories. An article is not repeated within 21 days; the fourth week can therefore begin rotating through articles posted during the first week. Each article post includes its feature image, title, excerpt (or meta description), and article link.

Before enabling it, add these repository secrets under **Settings → Secrets and variables → Actions**:

- `TELEGRAM_BOT_TOKEN`: the token from BotFather.
- `TELEGRAM_CHAT_ID`: the target channel or chat ID.

Add the bot to the channel as an administrator with permission to post. The workflow reads jobs from `src/data/snapshots/jobs.json` and published articles from `src/content/work-articles`. It ignores expired or permission-restricted jobs. Job links and article links point to the SSEGU Work site.

On its first run, the workflow records the current job inventory as a baseline to avoid labeling historical listings as newly collected. Posting history is stored in `.github/telegram-posting-state.json` and committed by the workflow, so it needs repository `contents: write` permission.

Use **Actions → Share SSEGU Work posts on Telegram → Run workflow** to send jobs, articles, or both manually.
