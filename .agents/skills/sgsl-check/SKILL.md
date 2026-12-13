---
name: sgsl-check
description: Quick check for missing SgSL signs in the DailyHands bank. Use when asked whether the sign bank is missing words, how far coverage reaches, or what the next letter batch is.
---

Run this from the repo root:

```bash
npm run signs:check -- --summary
```

Report, in a few lines:

- how many unique site words exist and how many have stored link params
- gaps inside the covered range — should be **0**; the two Foot alias words are not gaps
- the next batch id and its word count (e.g. `letterM`, 15 words)
- remaining words per letter

Rules:

- Read-only: never write files, start a batch, download assets, or run `signs:preview`/`signs:build`/`signs:insert`.
- The site index is authoritative; never compare display names.
- If the fetch fails, report the error and stop. Do not guess coverage from memory.
