# Sign bank batches

How DailyHands extends its sign bank one letter at a time. Five commands, two
human gates, a few manual release steps.

## Concepts

- **Coverage** — the site words the bank reaches, from `Able` up to the last
  covered word. It should always be one contiguous prefix; the index lists
  1,582 unique words and the goal is full parity.
- **Frontier** — the last site word the bank reaches. Derived from the stored
  `link` params in `app/data` on every run — never keep a range constant in
  code.
- **Remaining Word** — a site word after the frontier with no bank entry yet;
  the pool a batch draws from.
- **Missing Word** — a site word inside coverage with no entry. That is a bug,
  not planned work; the check should always report zero.
- **Batch** — one extension run: `letterM`, then `letterN`, … Each batch record
  is stored with the date it started as a `YYMMDD-` prefix: `261216-letterM`,
  `261216-letterN`, `261216-manual`. A re-run uses `261216-letterM2`; a batch
  not scoped to one letter uses `<YYMMDD>-manual`. `--letter` and bare
  `--batch` shorthands get today's prefix automatically.
- **Letter batch** — a batch that adds every remaining word of the next letter.
- **Insertion** — a reviewed remaining word: chosen name, base, tags and
  variant, ready to become an entry.
- **Word alias** — several words represented by one sign (`Feet`, `Foot`,
  `Foot (Unit)`; `Belief`/`Believe`; `Film`/`Cinema`). An index word covered
  this way with no link of its own counts as covered.
- **Preview** — every variant's GIF + Step 1 for the current batch.
- **Upload set** — the encoded/copied files for the current batch.

## Workspaces

`sign-images/` is a sibling of this repo. Inside it:

```
editor.html               review editor for the current batch (overwritten each batch)
batches/<batchId>/        records: remaining-words, manifest, insertions, logs
batches-preview/          single-batch: current batch's variant GIFs/stills only
batches-upload/           single-batch: current batch's upload set only
batches/assets/           shared not_found placeholders
batches/legacy/           Phase 1–4 provenance
<YYMMDD>_<lastWord>/      raw source GIFs + Step 1 stills, renamed on each transfer:
                          YYMMDD = transfer date; lastWord = alphabetically last
                          word (base) in the whole folder after copying, not just
                          the last one added (currently 261216_myanmar/)
```

The preview and upload folders are single-batch: the next batch's first command
empties both. Records accumulate (they are tiny). A batch is safe to delete once
it has been uploaded and inserted.

## Prerequisites

- `.env` present for the app (not needed by the tools).
- `sign-images/` exists at the default `../sign-images`; override with
  `--sign-images`.
- `sharp` installed (`npm install`).
- Network access to the NTU site; the index page can take ~10 s.

## 1. Quick check

```bash
npm run signs:check -- --summary
```

Fetches only the index and writes nothing. It reports coverage, missing words
inside it, the next batch, and remaining words per letter. The `sgsl-check`
skill wraps this.

## 2. Run a batch

The next batch is the next letter after the frontier. For `letterM` on 16 Dec
2026 (batch id `261216-letterM`):

```bash
npm run signs:check -- --letter M          # 1. remaining words (fetches each word page)
npm run signs:preview -- --letter M        # 2. download every variant + Step 1
npm run signs:edit -- --letter M           # 3. build the review editor
```

**Human gate — variant/naming review.** Open `sign-images/editor.html` in
Chrome. Mark every card reviewed, choose a variant where there is more than
one, set names/base/tags, then **Export**. The browser saves
`261216-letterM-insertions.json` to **Downloads**; move it to
`sign-images/batches/261216-letterM/insertions.json`.

```bash
npm run signs:build -- --letter M          # 4. upload set (prints flags)
```

Build prints any flags and writes them to `flags.csv` (e.g. `over_budget`,
`webp_not_smaller`, `timing_mismatch`). `over_budget` is normal for long clips;
for any other flag, per-base quality/width overrides can go in
`sign-images/batches/261216-letterM/overrides.json`, then re-run build.

```bash
npm run signs:insert -- --letter M         # 5. write app/data/letterM.ts
npm run typecheck
git diff                                   # review the data change
```

Insert creates `app/data/letter<X>.ts` and its `index.ts` export when missing.
It prints the `PROBLEM_IDS` / `EXCLUDED_IDS` lines to add to
`app/utils/signList.ts` by hand. It also tidies `batches-preview/` to only the
chosen own entries' source files, renamed to lowercase base names
(`<base>.gif`, `<base>_1.<ext>`); aliases and unchosen variants are removed.

### A letter-less insertion

Put the reviewed JSON in `sign-images/batches/<YYMMDD>-manual/insertions.json`
(with the build manifest beside it; pass the full dated id to address an older
batch) and run:

```bash
npm run signs:insert -- --batch manual     # today's date prefix is added
```

Entries still route to `letter<FirstLetter>.ts` by display name. A payload whose
site words fall outside the batch letter is refused unless `--allow-outside-letter`.

## 3. Manual release

1. Drag `sign-images/batches-upload/` into ImageKit `optimised/`. Upload **before**
   deploying the data change, or new signs 404.
2. Tell the assistant once that upload is done. It then:
   - copies `sign-images/batches-upload/` into the local `sign-images/optimised/`
     mirror;
   - copies the base-named source files from `sign-images/batches-preview/`
     into the existing raw archive folder (beside `optimised/`, named
     `<YYMMDD>_<lastWord>/` — see Workspaces), recomputes the alphabetically
     last word among all its GIFs, and renames the folder to
     `<today's YYMMDD>_<that word>`.
3. HEAD-check a few new files (e.g. `mrt.webp`, `mrt_1.jpg`).
4. In the bank's dev UI, run **Update Signs** to re-sync the Supabase `signs`
   table.
5. Decide on `VERSION_NUMBER` and the README changelog yourself; there is no
   per-batch policy and no tooling for it.
6. Commit the tooling/data changes when you are satisfied. Nothing is committed
   automatically.

## Retention

- `batches-preview/` and `batches-upload/` belong to one batch. Starting the
  next batch clears them; a same-batch re-run reuses them.
- Keep `batches/<batchId>/` as the record. `manifest.csv` is the durable
  validation source for `insert-signs`, so insertion works after the preview
  folder is cleared.
- Delete a batch folder only after upload + insertion are verified.

## Troubleshooting

- **Page returns HTTP 200 but no GIFs** — a dead site page (e.g. `At
  (preposition)`). The editor presets it to skip; include it with the
  `not_found` placeholder only for parity, and add its ID to `PROBLEM_IDS`.
- **Index has one more link than unique words** — `Candle` appears twice; the
  tools dedupe by normalised param.
- **There are no X words.** `--next` skips empty letters correctly.
- **404s after deploy** — assets were not uploaded before the data change.
- **`webp_not_smaller`** — the encoder fell back to the source size; check the
  `flags.csv` / `manifest.csv` row and consider a width override.
