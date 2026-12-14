# Sign asset refresh — shared understanding

Date: 2026-12-13
Status: Phases 1, 2 and 2b executed. **Phase 3 implemented (review editor ready); Phase 4 parked.**

## Goal

Refresh the SgSL sign assets for DailyHands from `blogs.ntu.edu.sg/sgslsignbank`, re-encode them to WebP, and prepare an upload-ready set for ImageKit — while preserving every existing entry's chosen sign variant, display name, and ID.

## Domain rules (established during the grill)

- **Bank parity**: within the covered range, every word on the NTU site should have a counterpart in the DailyHands bank. This is why `LASSK`/`Last` has always been kept in the bank even while excluded from gameplay.
- **Names are deliberate and frozen**: display names may differ from current site labels. Never rename an existing entry — `generateId` derives the ID from the name, and IDs are referenced by hard-mode exclusions and the Supabase `signs` table.
- **Stored `link` URLs are the authoritative mapping** from a bank entry to a site word, not name matching. All 785 stored links currently resolve to real words (verified 2026-12-13). Stale labels return HTTP 200 with an empty page, so a name-based pass silently skips signs.
- **One chosen variant per sign.** Different site variants may depict the same sign (e.g. `FOOT_a` vs `FOOT_b`); the user's explicit choice is the source of truth.
- **Variant identification is pixel-based**: compare the user's unoptimised Step 1 still against every variant's Step 1 still. Byte comparison fails because the site re-encodes (15,771 vs 15,600 bytes for an identical image). A correct match measures ~0; wrong variants measure 9–98.
- **`_1` still = the site's Step 1** ("Units of Sign" → Step 1 → `img1_*`). It is not extracted from the GIF.
- **Homographs**: hard-mode answers run through `getNormalised`, which strips parentheticals. `Foot (Unit)` therefore answers as "foot" and needs no exclusion; `Feet` normalises to "feet" and does need one (`FEEYIE`). This logic is correct and unchanged.
- **Country rename (2026-12-13)**: the 27 country entries moved from `(Place)` to `(Country)` and from the `place` tag to a new `country` tag in one migration. Their IDs changed (IDs derive from names); re-sync the Supabase `signs` table via the bank's dev "Update Signs" action. Display names remain frozen otherwise.
- **ID length (2026-12-13)**: sign IDs moved from 5 to 6 characters (3 from the name + 3 from the hash) to remove the `March (Noun)`/`Marsiling (Place)` collision. Every ID changed; `PROBLEM_IDS`/`EXCLUDED_IDS` were recomputed and Supabase must be re-synced. Phase 1–4 history below uses the old 5-character IDs.

## Site facts (2026-12-13)

- Index page: **1,578 words / 1,950 signs**. Range `Able`…`Movie`: **903 links / 902 unique words** (`Candle` appears twice).
- Word pages: ~290 KB of server-rendered HTML, TTFB ~2–5 s. Index page TTFB ~12 s (outlier).
- Images 302-redirect to `bpb-us-e1.wpmucdn.com`; GIF download ~1.8–4.7 MB/s.
- Per variant: one GIF (`class="w-100 img-fluid mb-2"`, alt `<WORD>_<variant>-demo`) plus **2–3 Step images**.
- **Step URLs live in plain HTML**: a `urls="url1, url2, …"` attribute on the `<ul>` inside the "Units of Sign" block. The visible `<img>` tags are injected client-side (`src="${url}"`), so parse the `urls` attribute, not the `<img>` tags.
- Image URLs are unpredictable (`files/formidable/{n}/{date}/{slug}-{hash}.gif`); each page must be fetched. Mixed eras: 2024, 2025, 2026-05-29, 2026-06-22; mixed resolutions (281×211 to 640×360).
- Site labels drifted (e.g. `(Job)`/`(Place)` dropped, `(Adj)`→`(Adjective)`, `(Math)`→`(Mathematics)`). Irrelevant for mapping because links are authoritative.
- Page structure can hold 1–3 Step images and 1–2 variants; do not assume fixed counts.

## Local asset facts

- Data: **785 entries → 736 unique image bases**, of which 736 includes `not_found` (used only by `Last`). No base declares conflicting still formats.
- `sign-images/260705_meeting`: **736 GIFs + 737 stills**, 847 MB, every GIF ≤ 2 MiB (median 1.07 MB, 46 near the clamp). This is the optimised upload set of the previous pass.
- `sign-images/251116_game`: **382 GIFs**, including pristine originals (e.g. `clinic` 5,700,328 bytes, byte-identical to the live site; `chickenpox` 7,875,082).
- Evidence of the clamp: `clinic` is 5,700,328 live, 2,096,043 locally. Untouched files match the site (e.g. `abuse` 1,861,470 both places); some untouched files were re-encoded on the site (e.g. `can` 714,639 → 719,245, pixel-identical).

## Reconciliation outcome

- All **785** stored links resolve to current site words. No dead links in the bank.
- Review items: `Date` family confirmed (`Date (Time)` ↔ `Date (time)`, pixel 0; `Date (Verb)` shares `Date (Love)`'s sign); `Foot` family sharing one sign confirmed **deliberate** (the `P1100418` clip and `FOOT_a` depict the same sign; `FOOT_a` chosen for quality).
- Unlinked site words: **119**. Of these, 2 are word aliases (`Feet (body part)` and `Foot (Unit of measurement)` are covered by the bank's `Feet`/`Foot`/`Foot (Unit)` entries, which point at `Foot (Body part)`). **117 remaining words** for Phase 3.
- Remaining words include `Age (verb)`, the whole 2026 upload batch (`About`, `Ache`, `Bacon`, `Bee`, `Camel`, `Giraffe`, `Horse`, `Kiss`, `Mail`, `Mirror`, …). Full list regenerable from the index + links.

## Phase 1 — decisions

- **Scope**: the 785 entries, minus `Last`'s placeholder base, plus `last` → **736 bases** (735 real existing + `last`). `Last` is now in scope: variant **`LAST_b`** (`P1090552_12-1`, 281×211), base name `last`.
- **Two sweeps overall**: Phase 1 (existing signs) and Phase 3 (missing signs), per the user's choice to verify discrepancies manually first.
- **Blind sweep**: visit every page and download the chosen asset even if a local copy appears identical. Cost measured as acceptable (~1–1.5 GB GIFs; page sweep ~15–25 min at concurrency 4–6).
- **Mapping**: derive each page from the entry's stored `link` `frm-word` value. Name matching is not used.
- **Variant rule**:
  - N = 1 variant → take it.
  - N > 1 → fetch each variant's Step 1, pixel-compare against the local `260705_meeting/<base>_1.<ext>` still. Exactly one under threshold **2** → chosen; record the score.
  - Zero or multiple matches → pause and ask. `Last` is special-cased to `LAST_b` (no local still).
- **Assets per base**: chosen variant's GIF **+ Step 1 only**. Record all Step URLs (1–3) in the CSV; do not download Steps 2/3.
- **Output**: `sign-images/261213_movie/<base>.gif` and `<base>_1.<source-ext>`. Prior source stills are preserved as-is (no re-encode).
- **Manifest**: `sign-images/manifest.csv`, outside the image folders. One row per base; Phase 1 fills source columns (`base, entries, site_page, variant_label, match_diff, gif_url, step1_url, steps, gif_bytes, still_ext, still_bytes`); Phase 2 fills output columns.
- **Tooling**: pipeline code in `dailyhands/tools/`, scripts in the root `package.json`, `sharp` as a devDependency. `npm run typecheck` must exclude `tools/` (or tools stay `.mjs`).
- **Mechanism**: Node `fetch` with bounded concurrency; no Chrome MCP for the bulk sweep. Parse `ul[urls]` for Steps and the GIF `alt`/`src` for variants. Pixel comparison in Node via `sharp` (validated conceptually with canvas).

## Phase 2 — decisions

- **Format**: animated **WebP for every file**, including GIFs already under 2 MB. The 2 MB threshold is retired; it was a size cap, not a quality measure.
- **Encoding**: `sharp`, quality **80**, effort 4. Soft flag at **500 KB** for visual QA; no hard cap. Outliers get individual treatment (lower q or dimension reduction).
- **Measured** (q80): `motorcycle` 114,180→38,276 (0.34); `can` 714,639→241,462 (0.34); `abuse` 1,861,470→562,472 (0.30); `clinic` 5,700,328→3,572,166 (0.63; 2,307,886 at q60). Expect ~3× typical, not 5–10×.
- **Timing**: frame count and delays preserved, except delays below ~20 ms are raised to 100 ms, matching the browser's GIF rule. Verify per file and flag mismatches.
- **No ImageKit-side optimisation** (cost avoidance). Everything is encoded locally before upload.
- **Output**: `sign-images/optimised/` — the complete upload set: `<base>.webp` + a copy of each still + the manifest columns. This is the folder dragged onto ImageKit.
- **Upload path**: verify the resulting ImageKit URL after drag-and-drop (folder may or may not be preserved). Then update `STORAGE_URL` to `https://ik.imagekit.io/dailyhands/optimised`.
- **Data changes, same deploy as the upload**:
  - `getImages` animated URL → `<base>.webp`.
  - `STORAGE_URL` → `…/dailyhands/optimised` ([app/utils/constants.ts:5](../../app/utils/constants.ts#L5)).
  - Correct `getImages` still format where the source extension differs from the declared format (driven by the CSV).
  - `Last`: base `not_found` → `last`.
  - Bump `VERSION_NUMBER` and update the README changelog.
- **Stills**: not optimised (15–35 KB); copied through untouched.

## Phase 3 — review editor (2026-12-13)

**Scope split (user decision):** Phase 3 delivers **only** the remaining-word list, the preview assets and the review editor, then stops. Everything after the exported JSON — building the upload set, quality review, data insertion, upload and verification — is **Phase 4**, parked until later.

### Scope and facts

- **117 remaining words → 117 entries.** Of the 119 unlinked site words, 2 are the deliberate Foot word aliases (no action). `At (preposition)` is a **dead site page** — empty at every spelling (`At`, `At (preposition)`, `At (Preposition)`), no GIFs — but the user chose to keep it for parity using the `not_found` placeholder and mark it a problem ID. Final expected bank size: **785 + 117 = 902 entries**.
- **Variant breakdown:** 78 words have exactly one variant; 38 have 2–4 (29×2, 8×3, 1×4 — `FILM` has four). 164 variants in total, every one with at least one Step 1.
- **Sense-labelled variants** where the pick changes meaning: `AGE (verb)` (single variant), `BRUSH_a (v)` / `BRUSH_c (n)`, `COOL_a (adj)` / `COOL_b (verb)`, `HIDE_a (verb)` / `HIDE_b (verb)`.
- **Every new GIF is > 2 MiB:** 164/164, range 2.96–11.13 MiB, median 5.24 MiB, 98 over 5 MiB, 9 over 8 MiB (`BLOCK_a` largest at 11.13 MiB); 898.8 MiB of source GIFs across all variants. Under the Phase 2b rule **all 116 new signs ship as WebP q80** (720 px width override where it beats the GIF). There is no GIF half this time.
- **Duplicate check:** 0 of the 164 new Step 1 stills match any of the 736 existing stills (closest 7.84; a match measures ≈0). No automatic hard-mode exclusions from identical assets. Semantic same-sign cases (different recordings) remain the user's call in the editor.
- **No naming collisions:** zero base collisions against the existing 736, zero display-name collisions, zero ID clashes (computed with the real `hash-it` hash), zero duplicates among the new words. One title-case change: `Age (verb)` → `Age (Verb)`.
- **Normalised-answer warning:** `Age (Verb)` normalises to `age`, colliding with the existing `Age (Noun)`. Harmless for hard mode (the answer is the same either way), so it is surfaced as a warning, not an exclusion.

### Editor (the single review artifact)

- `sign-images/phase3-review.html`: **one card per word** — the 116 addable plus `At (preposition)` pre-set to **skip** with a "site page has no sign" badge, so the omission is explicit.
- Per card, all prefilled and editable: **Include** toggle, **Name** (live computed ID beside it), **Base** (follows the name until edited; reset button), **Tags** (empty by default; chips for `place`, `animal`, `numeral`, `month`, `job`, `brand`), **Variant** radios with animated previews on the 38 multi-variant words, **Note**, read-only **link**.
- **Live validation:** duplicate/invalid names and bases are hard errors; normalised-answer clashes are warnings.
- **State:** autosaved to `localStorage`; per-card review mark plus section-level "Looks good"; progress counter; A–M sections; "unreviewed" filter.
- **Export** downloads `phase3-insertions.json` (copy-to-clipboard alternative). Export refuses while any card is unreviewed or any included multi-variant sign lacks a choice. The exported JSON **is the approval** for the whole insertion.
- **Previews** are local copies of **all 164 variants' GIFs + Step 1s** in `sign-images/phase3-preview/` (throwaway, **~900 MiB** — corrected from the earlier ~300 MB estimate), named by sanitised site variant label so editor renames cannot break the page.

### Phase 4 — parked pipeline (not built in Phase 3)

1. Validate `phase3-insertions.json` (names, bases, IDs, review flags); hard-fail on error.
2. Build `sign-images/phase4-upload/` — one animation + one Step 1 per included word, named by the **final base**; all WebP q80 under Phase 2b, with a width-720 retry when it produces the smaller file.
3. Generate `phase4-quality-review.html` (source GIF vs encoded WebP); user eyeballs before upload.
4. Generate the TS entry blocks and insert them **in alphabetical position** into the 13 letter files by lowercased `localeCompare`, in the established property order; Prettier-formatted. Existing entries are never reordered (two pre-existing inversions in `letterD`/`letterM` are left alone).
5. `npm run typecheck`; parity report → 902 entries; the only site words with no own link param are the 2 Foot aliases (covered indirectly by `Foot (Body part)`).
6. User reviews `git diff` before committing.

### Facts for Phase 4

- `TOTAL_SIGNS = 1578` in [app/routes/bank.tsx:53](../../app/routes/bank.tsx#L53) already matches the site; no change needed.
- Upload `phase4-upload/` into ImageKit `optimised/` **before** deploying the data change (otherwise 404s); the user uploads manually.
- After insertion, the bank's dev-only "Update Signs" action re-syncs the Supabase `signs` table (user action).
- No version bump or README changelog entry until the Vercel push (standing decision).
- Delete `phase3-preview/` once the Phase 4 upload set is built.

## Risks and checklist

- [ ] Verify the ImageKit folder path after upload before changing `STORAGE_URL`.
- [ ] Check the CSV's timing-mismatch flags (sub-20 ms delays).
- [ ] Visually QA the >500 KB outliers (e.g. `clinic`).
- [ ] Land code changes with the upload, not before (otherwise 404s).
- [ ] Treat word labels as unreliable; always use the stored `link` and verify emptiness on HTTP 200.
- [ ] Keep the sweep polite: bounded concurrency, descriptive UA.
- [x] **Frozen exclusion (resolved 2026-12-13):** the `Frozen (Adj)` entry's id literal was `generateId("Frozen")`, which produced `FRORO` and kept the exclusion working; the literal was corrected to the display name at the same time as the `Boon Lay (Place)` and `Marsiling (Place)` literals. After the 6-character migration the exclusion is `FROZGE`.

## Key evidence

- Sample WebP conversions: `C:/Users/zschu/AppData/Local/Temp/dh-tools/convert-test.mjs`.
- Link coverage + missing list: `C:/Users/zschu/AppData/Local/Temp/dh-sweep-scripts/coverage.mjs`.
- Page parser (Step URLs via `ul[urls]`): `C:/Users/zschu/AppData/Local/Temp/dh-sweep-scripts/parse-word.mjs`.

## Phase 1 execution (2026-12-13)

- **Completed: 736/736 bases `ok`.** `sign-images/261213_movie/` holds 736 GIFs + 736 Step 1 stills (1.6 GB). `sign-images/manifest.csv` has 736 rows, all `ok`; `phase1-ambiguous.csv` and `phase1-errors.csv` are empty (headers only).
- **Six variant choices** (recorded in `sign-images/phase1-choices.json`):
  - `awake` → `AWAKEext`. The site has no Step 1 for this variant; the user's existing `awake_1.jpg` (first frame of the GIF) is retained as the still.
  - `big` → `BIGfive`, `black` → `BLACKix`, `choose` → `CHOOSEf`, `float` → `FLOATfive`.
  - `malaysia` → `MALAYSIA (Place)`.
- **Page override**: the shared `malaysia` base (Malay + Malaysia (Place)) sources from `Malaysia (Place)` (one variant, pixel diff 0 against the local still), not the first entry's two-variant Malay page.
- **Parser correction**: a variant may have an empty "Units of Sign" section (Awake's first, Drink's first). Steps are associated with their variant section rather than zipped by count; variants without a Step image fall back to the user's existing still when chosen.
- **Rate limiting**: two pages returned HTTP 429 mid-run; a sequential retry succeeded.
- **Tooling**: `tools/signs/sweep.mjs` + `tools/signs/lib/{data,site,images,manifest}.mjs`; `npm run signs:sweep`; `sharp` as a devDependency; `tsconfig.json` excludes `tools`. Review sheets: `tools/signs/review-sheets.mjs` → `sign-images/phase1-review/`. Run log: `sign-images/phase1-run.log`.
- **Verification**: `npm run typecheck` exits 0; output files non-empty; no duplicate bases; all manifest sizes populated.

## Phase 2 execution (2026-12-13)

- Encoded **736/736** GIFs to animated WebP (q80, effort 4, loop preserved): **1,563.6 MB → 791.7 MB (49.4% smaller)**.
- Status: **489 `ok`, 247 `over_budget` (>500 KB)**, 0 errors, 0 `timing_mismatch`, 0 `webp_not_smaller`.
- Five high-resolution sources were downscaled to **720 px** via `sign-images/phase2-overrides.json` (`just`, `grocer`, `classroom`, `basketball`, `alright`): 42 MB → 5.2 MB combined, all now below their GIFs, timing preserved; `alright` fell under the 500 KB budget.
- The remaining large outputs are the 560×498, 60–72-frame high-motion signs (4–5 MB, ratio ~0.62). The optional q70 pass was **not** applied.
- Artifacts: `sign-images/optimised/` (736 `.webp`), `sign-images/manifest.csv` (Phase 2 columns), `sign-images/phase2-flags.csv` (247 rows), `sign-images/phase2-review.html`, `sign-images/phase2-overrides.json`, `sign-images/phase2-run.log`.
- **Upload set assembled**: `sign-images/optimised/` now contains 736 `.webp` + 736 stills + the canary `aa_small.jpg` = **1,473 files (826 MB)**, no zero-byte files.
- **Phase 2.5 not started**: ImageKit upload, URL verification, and app data changes remain deferred.

## Phase 2b — mixed GIF/WebP policy (2026-12-13)

- **Quality decision**: keep the pristine GIF when the source is ≤ 2 MiB (505 bases); encode WebP at q80 only when > 2 MiB (231 bases). This supersedes the all-WebP Phase 2 set.
- **Mixed upload set**: 505 `.gif` + 231 `.webp` + 736 stills + `aa_small.jpg` = **1,473 files (1,086.3 MB)** from 1,563.6 MB of source GIFs. The five HD WebP files keep the 720 px width override.
- **Car still fixed**: its source still was a 1920×1080 screenshot that did not match its 600×338 GIF. It is now GIF frame 0 (600×338) in both `261213_movie/car_1.jpg` and the upload set.
- **Data model**: `getImages` takes an options object `{ name, formatStatic, formatAnimated = "gif" }`. All 785 data calls are object-form; the 247 entries on the 231 WebP bases set `formatAnimated: "webp"`; everything else uses the `"gif"` default. Phase 2.5 still-format corrections are preserved.
- **Versioning**: `VERSION_NUMBER` reverted to `v0.5.0`; the `v0.6.0` README entry was removed. No version bump or changelog until the Vercel push.
- **QA**: 229 of the 231 WebP bases are flagged `over_budget` (>500 KB); zero timing mismatches and zero errors. Review page: `sign-images/phase2-review.html`; flags: `sign-images/phase2-flags.csv`.
- **Upload**: the user reuploads manually. Recommended to delete the existing ImageKit `optimised/` folder first, removing the 505 stale `.webp` files from the previous all-WebP run.

## Phase 3 execution (2026-12-13)

- **Scope**: remaining words + previews + the review editor only; the post-export pipeline is Phase 4.
- **Tools added**: `tools/signs/phase3-gaps.mjs`, `phase3-preview.mjs`, `phase3-editor.mjs`; helpers `lib/ids.mjs` (verified replica of `generateId`) and `lib/log.mjs` (console tee to a file). Scripts: `signs:phase3`, `signs:phase3:targets`, `signs:phase3:preview`, `signs:phase3:editor`.
- **Parser fix**: `tools/signs/lib/data.mjs` now tolerates the trailing comma Prettier adds to multi-line `getImages` calls. Before the fix the sweep thought 247 existing entries were absent (364 apparent remaining words, 536 covered params); after it, all 785 entries / 736 bases / 783 params parse correctly.
- **Sweep**: 117 remaining words / 116 addable / 1 empty (`At (preposition)`) / 164 variants / 38 multi-variant / 0 errors, 59 s. Artifacts `sign-images/phase3-targets.json` + `.csv`; live log `sign-images/phase3-gaps.log`.
- **IDs**: the replica resolves 31 of 32 `EXCLUDED_IDS`; `FRORO` appeared stale at the time (see Risks; resolved 2026-12-13).
- **Previews**: **164/164** variant GIFs + Step 1s downloaded in 53 s (901.51 MB, 329 files, 0 errors); manifest at `phase3-preview/manifest.json`; live log `sign-images/phase3-preview.log`. GIFs verified animated (120–156 frames, 20 ms, looping).
- **Editor**: `sign-images/phase3-review.html` — 117 cards, 164 animated previews **plus each variant's Step 1 still** (328 images total, labelled GIF / Step 1), editable name/base/tags/note, variant radios, live ID and collision warnings, `localStorage` autosave, section "Looks good", filters, export + copy JSON. Verified in Chrome from `file://`: 117 cards / 164 images; defaults correct (`Age (Verb)` → `age_verb` / `AGESJ`, warning for `Age (Noun)`); rename to `Able` triggers both the duplicate-name and `ABLYM` ID errors; export blocked with exactly the 38 missing variant choices, then clean; state survives reload.
- **Empty card quirk**: the site index stores `At  (preposition)` with a double space in `frm-word`; the editor keys on the param as-is, so the card and its skip state are stable.

### Export received (2026-12-13)

- User exported `phase3-insertions.json` (50 KB). Canonical copy: `sign-images/phase3-insertions.json`; the untouched raw export is preserved as `sign-images/phase3-insertions.raw.json`.
- **117 cards, 117 reviewed, 117 included.** The user renamed 18 animal words to `X (Animal)`; `Age (verb)` → `Age (Verb)`; 17 cards carry the `animal` tag. One card used "No preference" (`Film`), superseded by its note.
- **Animal base names drop the parenthetical:** the display name keeps `(Animal)`, the image base is the bare word (`elephant`, not `elephant_animal`). Only `elephant_animal` needed correcting; the other 16 were already bare.
- Every exported ID matches the Node `generateId` replica; no duplicate names, bases or IDs.
- **Resolved special cases** (from the cards' notes, encoded as structured fields in the canonical JSON):
  - `At (Preposition)` — include with `not_found` placeholders: `base: "not_found"`, `placeholder: true`, `problemId: true`; add `ATDCW` to `PROBLEM_IDS`.
  - `Belief` — reuse Believe's images: `base: "believe"`, `aliasOf: "Believe"`, `excludeHardMode: true`, `deferTo: "Believe"`; add `BELYV` to `EXCLUDED_IDS`.
  - `Film` — reuse Cinema's images: `base: "cinema"` (existing jpg/GIF base), `aliasOf: "Cinema"`, `excludeHardMode: true`, `deferTo: "Movie"`; add `FILVI` to `EXCLUDED_IDS` (`CINTP` is already excluded).
- **Placeholder assets:** `optimised/not_found.*` are both 404; in the old folder `sign-images/not_found_1.png` is 200 but `sign-images/not_found.gif` is 404. Local copies exist in `260705_meeting` (`not_found.gif` 18,579 B, `not_found_1.png` 39,622 B). Phase 4 must copy both into `phase4-upload/`.
- **Phase 4 upload count:** 117 entries − 2 aliases (Belief, Film) − 1 placeholder (At) = **114 new sign assets** (114 WebP + 114 stills) + the 2 `not_found` placeholder files = **230 files**.

## Phase 4 execution (2026-12-13)

- **Build:** 114 own entries encoded to WebP q80; 2 aliases (Belief → `believe`, Film → `cinema`); 1 placeholder (At → `not_found`). **230 files** (114 WebP + 114 stills + `not_found.gif` + `not_found_1.png`), **0 empty, 0 errors**. Source **609.36 MB → 199.27 MB**. All 114 carry only `over_budget` (>500 KB) — expected, since every source is 3–11 MB; zero timing/size/loop issues. Widths 363–665 px, so no 720 px retry was needed.
- **Quality page:** `sign-images/phase4-quality-review.html` — 114 cards (source GIF vs WebP), aliases/placeholder noted.
- **Local staging:** `phase4-stage.mjs` copies the upload set into `optimised/` (now **1,703 files**, +230, 201.14 MB) and the chosen originals into `261213_movie/` (now **1,702 files**: +114 GIFs + 114 stills + `not_found.*`, 611.23 MB). Both folders have 0 empty files. `phase4-upload/` and `phase3-preview/` are left intact.
- **Animal base rule applied:** `elephant` (not `elephant_animal`); the other 16 were already bare.
- **Insertion:** 117 entries into 13 letter files; **additions only, 0 deletions** (no existing entry reordered). Data now **902 entries / 900 unique link params**; `npm run typecheck` exits 0.
- **ID sets:** `PROBLEM_IDS` = `ATDCW`; `EXCLUDED_IDS` gains `BELYV` (Belief → Believe) and `FILVI` (Film → Cinema, Movie).
- **Samples verified:** At (Preposition) → `not_found` (png/gif); Belief/Believe → `believe` (jpg/webp); Film → `cinema` (jpg/gif); Elephant (Animal) → `elephant`; Ant (Animal) → `ant`; Age (Verb) → `age_verb`.
- **Pending (user):** upload `phase4-upload/` (230 files) into ImageKit `optimised/`, then HEAD-check `ant.webp`, `ant_1.jpg`, `age_verb.webp`, `believe.webp`, `believe_1.jpg`, `not_found.gif`, `not_found_1.png`. New signs 404 in dev until the upload. Optionally run the bank's "Update Signs" action to re-sync Supabase.
- **Git:** the user committed Phase 3 at `c4c24d7`; all Phase 4 changes are **uncommitted and unstaged** per instruction. No version bump or README entry until the Vercel push.
- **Cleanup:** delete `phase3-preview/` only after the upload is verified; it is also the source for any rebuild.

## Tooling restructure (2026-12-13)

The phase-named tooling was retired after Phase 4. The sign bank now extends in
letter-scoped batches (`letterM`, `letterN`, …) with coverage derived from stored
link params; see [adr/0001-letter-batch-pipeline.md](adr/0001-letter-batch-pipeline.md)
for the decision and [GLOSSARY.md](GLOSSARY.md) for the vocabulary.

- Five commands: `signs:check`, `signs:preview`, `signs:edit`, `signs:build`,
  `signs:insert` (runbook: `tools/workflows/sign-bank.md`).
- Workspaces: `sign-images/batches/<batchId>/` records;
  `sign-images/batches-preview/` and `sign-images/batches-upload/` single-batch
  preview and upload folders; shared placeholders in `sign-images/batches/assets/`.
- Phase 1–4 records were moved to `sign-images/batches/legacy/`; the three
  review pages and the regenerable remaining-word/supabase file list were deleted.
- `sgsl-check` skill wraps `signs:check --summary` for a read-only coverage check.
- Scope was tooling only: no batch was run, and the app data was not modified.
