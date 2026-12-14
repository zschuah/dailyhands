---
name: sgsl-check
description: Quick check for remaining SgSL signs in the DailyHands bank. Use when asked whether the bank has words left to add, how far coverage reaches, or what the next letter batch is.
---

Run this from the repo root:

```bash
npm run signs:check -- --summary
```

Report, in a few lines:

- how many unique site words exist and how many have stored link params
- missing words inside coverage — should be **0**; the Foot **word aliases** count
  as covered
- the next batch id and its **remaining-word count** (e.g. `letterN`, 42 words)
- remaining words per letter

Rules:

- Read-only: never write files, start a batch, download assets, or run `signs:preview`/`signs:build`/`signs:insert`.
- The site index is authoritative; never compare display names.
- If the fetch fails, report the error and stop. Do not guess coverage from memory.
