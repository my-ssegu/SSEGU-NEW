# Telegram posting for SSEGU Work

The Work workflow runs jobs at 06:00, 12:00 and 18:00 EAT. The separate Main workflow runs main/news articles at the same three daily slots. GitHub Actions cron uses UTC (03:00, 09:00 and 15:00); scheduled runs may start a little late.

Each job slot can publish up to ten regular jobs, for a maximum of 30 regular jobs per day across all three slots. The selection draws from all eligible active job sources and countries, prioritizes newly collected listings, and then fills from other available jobs. Expiring-soon jobs are a separate stream and do not use the regular-job quota. Jobs are not repeated after posting. Expiring jobs are posted once as they enter the seven-day deadline window.

Each main/news article slot can publish up to ten published articles, for a maximum of 30 articles per day. During days 1–21 of each month, the workflow posts catalog articles not previously posted, prioritizing new articles. From day 22 through month end, it continues prioritizing new articles and fills remaining slots from the persistent posted history, choosing the least recently recapped first. The recap history and sequence carry across month boundaries. Each post includes its feature image, title, excerpt, and current article link.

Before enabling it, add these repository secrets under **Settings → Secrets and variables → Actions**:

- `TELEGRAM_BOT_TOKEN`: the token from BotFather.
- `TELEGRAM_CHAT_ID`: the target channel or chat ID.
- `TELEGRAM_CHAT_ID_2`: the main/news channel ID for the same bot.

Add the bot to both channels as an administrator with permission to post. The Work workflow reads jobs from `src/data/snapshots/jobs.json`; the Main workflow reads published articles from `src/content/articles`. Job links point to SSEGU Work, while article links point to the main site.

On its first run, the workflow records the current job inventory as a baseline to avoid labeling historical listings as newly collected. Posting history is stored in `.github/telegram-posting-state.json` and committed by the workflow, so it needs repository `contents: write` permission.

Use **Actions → Share SSEGU Main articles on Telegram → Run workflow** to send the main/news article set manually.
