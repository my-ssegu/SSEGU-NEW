# Telegram posting for SSEGU Work

The `Share SSEGU Work posts on Telegram` GitHub Actions workflow posts one eligible job at 06:00 EAT and one published Work article at 08:00 EAT each day. GitHub Actions cron runs in UTC, so the workflow uses 03:00 and 05:00 UTC. GitHub may start scheduled workflows a little after the requested time.

Before enabling it, add these repository secrets under **Settings → Secrets and variables → Actions**:

- `TELEGRAM_BOT_TOKEN`: the token from BotFather.
- `TELEGRAM_CHAT_ID`: the target channel or chat ID.

Add the bot to the channel as an administrator with permission to post. The workflow reads jobs from `src/data/snapshots/jobs.json` and published articles from `src/content/work-articles`. It ignores expired or permission-restricted jobs. Job links and article links point to the SSEGU Work site.

The workflow posts at most one new job per run and records its canonical URL so it will not post that job again. Article posts rotate through published Work articles and do not repeat the same article within 21 days. Posting history is stored in `.github/telegram-posting-state.json` and committed by the workflow, so the workflow needs repository `contents: write` permission.

Use **Actions → Share SSEGU Work posts on Telegram → Run workflow** to send a job, an article, or both manually.
