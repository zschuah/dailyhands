# Sign asset refresh — shared understanding

Date: 2026-12-13
Status: Phase 1 and Phase 2 specified. **Phase 3 parked by the user's choice.**

## Goal

Refresh the SgSL sign assets for DailyHands from `blogs.ntu.edu.sg/sgslsignbank`, re-encode them to WebP, and prepare an upload-ready set for ImageKit — while preserving every existing entry's chosen sign variant, display name, and ID.

## Domain rules (established during the grill)

- **Bank parity**: within the covered range, every word on the NTU site should have a counterpart in the DailyHands bank. This is why `LASSK`/`Last` has always been kept in the bank even while excluded from gameplay.
- **Names are deliberate and frozen**: display names may differ from current site labels. Never rename an existing entry — `generateId` derives the ID from the name, and IDs are referenced by hard-mode exclusions and the Supabase `signs` table.
- **Stored `link` URLs are the authoritative mapping** from a bank entry to a site word, not name matching. All 785 stored links currently resolve to real words (verified 2026-12-13). Stale labels return HTTP 200 with an empty page, so a name-based pass silently skips signs.
- **One chosen variant per sign.** Different site variants may depict the same sign (e.g. `FOOT_a` vs `FOOT_b`); the user's explicit choice is the source of truth.
- **Variant identification is pixel-based**: compare the user's unoptimised Step 1 still against every variant's Step 1 still. Byte comparison fails because the site re-encodes (15,771 vs 15,600 bytes for an identical image). A correct match measures ~0; wrong variants measure 9–98.
- **`_1` still = the site's Step 1** ("Units of Sign" → Step 1 → `img1_*`). It is not extracted from the GIF.
- **Homographs**: hard-mode answers run through `getNormalised`, which strips parentheticals. `Foot (Unit)` therefore answers as "foot" and needs no exclusion; `Feet` normalises to "feet" and does need one (`FEEXA`). This logic is correct and unchanged.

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
- Unlinked site words: **119**. Of these, 2 are deliberate aliases (`Feet (body part)` and `Foot (Unit of measurement)` are covered by the bank's `Feet`/`Foot`/`Foot (Unit)` entries, which point at `Foot (Body part)`). **117 genuine gaps** remain for Phase 3.
- Genuine gaps include `Age (verb)`, the whole 2026 upload batch (`About`, `Ache`, `Bacon`, `Bee`, `Camel`, `Giraffe`, `Horse`, `Kiss`, `Mail`, `Mirror`, …). Full list regenerable from the index + links.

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

## Phase 3 — parked

- Scope invariant: the **117 genuine gaps + Last**; same page/still/variant pipeline; **nothing inserted into the repo without the user's approval**.
- Deliberately unresolved until Phase 2 runs: variant-selection UX for new signs (batch contact sheets vs one-by-one), naming conventions for new entries, tag inference, hard-mode homograph exclusions, automated data-entry generation, insertion mechanics.
- `TOTAL_SIGNS` in [app/routes/bank.tsx:53](../../app/routes/bank.tsx#L53) is stale at 1357 while the site reports 1,578 words; revisit in Phase 3.

## Risks and checklist

- [ ] Verify the ImageKit folder path after upload before changing `STORAGE_URL`.
- [ ] Check the CSV's timing-mismatch flags (sub-20 ms delays).
- [ ] Visually QA the >500 KB outliers (e.g. `clinic`).
- [ ] Land code changes with the upload, not before (otherwise 404s).
- [ ] Treat word labels as unreliable; always use the stored `link` and verify emptiness on HTTP 200.
- [ ] Keep the sweep polite: bounded concurrency, descriptive UA.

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
