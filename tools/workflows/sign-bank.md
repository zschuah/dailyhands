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
  `261216-letterN`, `261216-missing`. A second batch for the same letter that
  day uses `261216-letterM2` — a continuation chunk or a re-run; a Missing
  Word batch uses `<YYMMDD>-missing`, and other letter-less batches use a
  short descriptive suffix. `--letter` and bare `--batch` shorthands get
  today's prefix automatically.
- **Letter batch** — a batch that adds up to 30 remaining words of the next
  letter, in site order. A letter with more than 30 remaining words takes
  several letter batches (`letterN`, `letterN2`, …) and is covered once none
  of its words remain. Missing Word batches are not capped.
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
inside it, the next batch, and remaining words per letter. When the next letter
has more than 30 words, the `Next:` line shows the chunk, e.g. `batch of 30 of
43 word(s)`. The `sgsl-check` skill wraps this.

## 2. Run a batch

The next batch is the next letter after the frontier, capped at 30 remaining
words. For `letterM` on 16 Dec 2026 (batch id `261216-letterM`):

```bash
npm run signs:check -- --letter M          # 1. remaining words (fetches each word page)
# assistant step: review the batch record and add suggestedLesson +
# suggestedLessonReason to every remainingWords item
npm run signs:preview -- --letter M        # 2. download every variant + Step 1
npm run signs:edit -- --letter M           # 3. build the review editor
```

If the letter has more than 30 remaining words, this batch takes only the first
30. After inserting it, the frontier sits mid-letter; run the next chunk with
`--letter N --batch letterN2` (the record for `letterN` already exists, and the
error hint says so). Each chunk follows the same five commands; the letter is
complete once none of its words remain, and only then can the next letter
start.

When the quick check reports Missing Words inside coverage, start a missing
batch instead of the next letter (default id `<YYMMDD>-missing`). A missing
batch takes every missing word in one uncapped batch:

```bash
npm run signs:check -- --missing           # 1. fetch the missing words
# assistant step: add suggestedLesson + suggestedLessonReason
npm run signs:preview -- --batch missing   # 2. download previews
npm run signs:edit -- --batch missing      # 3. build the review editor
```

The assistant curates the per-card `suggestedLesson` / `suggestedLessonReason`
fields in the batch's `remaining-words.json` before `signs:edit`: exact or
similar-word glossary matches inherit that lesson, and unmatched words get a
chosen `LxL99` level. The editor pre-fills the suggested lesson and shows the
reason as a helper line under the Lesson input; the reviewer can override it.

**Human gate — variant/naming review.** Open `sign-images/editor.html` in
Chrome. Each card's **site ↗** link opens the NTU word page in a new tab for
cross-checking. Mark every card reviewed, choose a variant where there is more
than one (required), set names/base/tags, then **Export**. The browser saves
`261216-letterM-insertions.json` to **Downloads**; leave it there and pass
its path with `--insertions` (build copies it into the batch record).

The card **Note** box is the channel for anything the editor has no control
for. The assistant reads every non-empty `note` in the exported insertions
JSON **before `signs:build`** and applies actionable ones to the cards:

- **Alias** (e.g. "same sign as Germany (Country) — use those images") → set
  `aliasOf` to the exact existing sign name and `base` to that sign's base.
  Build then reuses those images and leaves the card's own GIF/still out of
  the upload set. Add the alias entry's ID to `EXCLUDED_IDS` in
  `app/utils/signList.ts` at insert time so Hard Mode defers to the original.
- **Skip / placeholder** → set `include: false` (or `placeholder: true` for an
  empty site page).
- Anything else ambiguous → ask the reviewer instead of guessing.

The assistant reports each interpreted note (card → action) before the build
is uploaded.

```bash
npm run signs:build -- --letter M --insertions ~/Downloads/261216-letterM-insertions.json   # 4. upload set (prints flags)
```

Use the full Downloads path if your shell does not expand `~`.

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

Run `signs:build -- --batch missing --insertions <Downloads>/<batchId>-insertions.json`
(which records the insertions JSON in `sign-images/batches/<id>/` alongside the
build manifest; pass the full dated id to address an older batch), then:

```bash
npm run signs:insert -- --batch missing    # today's date prefix is added
```

`signs:insert` also accepts `--insertions FILE` directly.

Entries still route to `letter<FirstLetter>.ts` by display name. A payload whose
site words fall outside the batch letter is refused unless `--allow-outside-letter`.

## 3. Manual release

1. Drag `sign-images/batches-upload/` into ImageKit `optimised/`. Upload **before**
   deploying the data change, or new signs 404.
2. Tell the assistant once that upload is done. Before copying anything, it
   checks a few representative new files — the first and last word in
   `sign-images/batches-upload/`, both animated and still (e.g. `coach.webp`,
   `coach_1.jpg`, `human.webp`, `human_1.jpg`) — at
   `${STORAGE_URL}/<file>` (`https://ik.imagekit.io/dailyhands/optimised/<file>`).
   Each should return HTTP 200 with a matching content type; if any fail, stop
   and report the failing URLs before copying. This check is part of every
   release.
3. Only after those URLs pass, the assistant:
   - copies `sign-images/batches-upload/` into the local `sign-images/optimised/`
     mirror;
   - copies the base-named source files from `sign-images/batches-preview/`
     into the existing raw archive folder (beside `optimised/`, named
     `<YYMMDD>_<lastWord>/` — see Workspaces), recomputes the alphabetically
     last word among all its GIFs, and renames the folder to
     `<today's YYMMDD>_<that word>`.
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
