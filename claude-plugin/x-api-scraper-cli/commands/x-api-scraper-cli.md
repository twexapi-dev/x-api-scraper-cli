---
description: Use the x-api-scraper skill to install, configure, test, or run x-api-scraper CLI read workflows.
---

# x-api-scraper CLI

Use the installed `x-api-scraper-cli` skill for this task.

Prefer this command when the user wants to:

- install or run the `x-api-scraper` CLI
- configure an API key or saved app config
- inspect request construction with `--dry-run`
- call x-api-scraper read endpoints with convenience commands or raw paths
- fetch profiles, search tweets, look up timelines, or get global trending tweets

Default behavior:

1. Check whether `x-api-scraper` is available.
2. Use saved app auth or `X_API_SCRAPER_KEY` for read requests.
3. Prefer convenience read commands first.
4. Use `--dry-run` to preview request construction when helpful.
