# Learn mode — shared understanding

Date: 2026-12-29
Status: **Shared understanding reached (grilling session). Phases 1–2 built.**

Units, the Hairline Terrain, the Belt and the HomeChooser stay scrapped. The
`lesson` labels in `app/data/letter*.ts` remain the source of lessons.

## Build phases

- **Phase 1 — Learn mode UI with a fixed session.** `/learn` route (meta
  title "Learn"); Home Learn button as a plain `Link` (not disabled yet).
  Session hardcoded to the first 10 alphabetical `L1L6` words (16 entries),
  isolated in one session-source function. `learnt`/resolved state lives only
  in the page component (no persistence, no `AppContext`); Finish navigates
  to `/dashboard` and re-entering `/learn` shows the same 10 fresh.
  Logo-only header (no pill
  bar), bottom ghost Exit, no headings, `bg-zinc-300` shell. `ProgressLinear`,
  icon row, looping `Card`, 4 same-lesson options, self-built drawer,
  `InfoButton`. No locking; Bank/CardTrio/Hard Mode untouched.
- **Phase 2 — Real state & locking.** `learnedIds` in `AppContext`
  (`useSSRLocalStorage("learnedSigns", [])`), appended on correct option click
  together with the session-scoped `recentlyLearnt` list. Starter set
  (`L1L3`–`L1L5`) + unlocked helpers (`getUnlockedSet`, `getLearnablePool`,
  `getUpcomingLesson`, `getLearnSession`, `hasUnlearnt`); session source is
  the earliest lesson with unlearnt words → first 10 alphabetical, frozen on
  Start. When nothing is left: Home Learn button is a disabled `<button>` and
  `/learn` redirects home (`replace`) — no empty-state screen. Navbar "Reset
  progress" clears `learnedIds` + `recentlyLearnt`; Bank locked tiles
  (`PiLockFill`, dimmed/grayscale, clicks do nothing); CardTrio/Hard Mode
  pools filtered to unlocked; Dashboard counts starter ∪ learned.

## Model

- **Lesson** = one existing `lesson` label. All 31 labels are lessons,
  including `LxL99`. Curriculum order: `L1L3` … `L1L11`, `L1L99`, `L2L1` …
  `L2L10`, `L2L99`, `L3L1` … `L3L10`, `L3L99`. Lesson labels are internal
  teacher metadata and are never shown to the user.
- **Starter set** = entries labelled `L1L3`, `L1L4`, `L1L5` (51 entries).
  Unlocked from the start and treated as known; never taught in Learn.
  Derived from lesson labels in code, not stored per user.
- **Learnable pool** = `SIGN_LIST` minus starter set minus learned signs.
- **Upcoming lesson** = earliest lesson in curriculum order with at least one
  learnable word.
- **Unlocked** = starter set ∪ learned signs. Everything else is **locked**.
  Learned state attaches to a Bank entry, not to its sign recording: entries
  sharing one sign (e.g. `Actor (Job)` / `Actress (Job)`) are learned
  separately.
- **Learn session** = up to 10 learnable words from the upcoming lesson:
  sorted alphabetically by `name`, first 10 (or all remaining if fewer).
  Never crosses into another lesson (small tail sessions accepted).
  Preview order is alphabetical (same as selection). Pressing Start shuffles
  the session once for the question order; after a wrong answer's Next the
  remaining list is shuffled again (the next word may be the same one).

## Persistence

- `learnedIds: string[]` (bank entry ids) in `AppContext`, backed by
  `useSSRLocalStorage("learnedSigns", [])` — same pattern as `score`.
- A correct option click (including the last word that opens Finished)
  immediately appends the entry id to `learnedIds` and appends it to the
  session-scoped `recentlyLearnt` list (`localStorage["recentlyLearnt"]`,
  written synchronously with `safeJsonStringify`). The first correct click of
  a new session replaces the previous session's list; leaving mid-session
  keeps the learnt words and the partial recent list.
- "Reset progress" item in the Navbar menu (beside "Reset score") with
  `confirm("Are you sure you want to reset your progress?")`; clears
  `learnedIds` to `[]` and removes `recentlyLearnt`. Score is untouched.
- Shared helpers derive the unlocked set / `hasUnlearnt` so Learn, Bank,
  CardTrio, Hard Mode and Dashboard agree.

## Unlocking elsewhere

- **Bank**: all entries still listed. Locked entries are visibly locked —
  the name/label is `opacity-50 grayscale` with a small `PiLockFill` icon
  beside it. Clicking a locked tile toggles a popover above it
  (`bg-base-100 text-base-content rounded-xl shadow-lg p-4`): "This word is
  locked.", "Learn to unlock it.", and a "View on the NTU sign bank" link
  (`sign.link`, new tab); outside click or a second click closes it. No GIF
  reveal on locked tiles. Unlocked entries behave as today.
- **Bank unlocked filter**: standalone `btn btn-sm` below the search row,
  label "See unlocked only" off (`btn-dash`) / "See all" on (`btn-primary`),
  `aria-pressed`; component
  state, off by default (not persisted); ANDs with the search text. `Clear`
  resets search text only. `LetterScrubber` stays on all `AVAILABLE_LETTERS`.
  The Bank header shows `ProgressCircular` (unlocked of `SIGN_LIST.length`);
  the old bank-coverage stats live only in the `IS_DEV` section. The Bank
  scroll-to-top button was removed; scroll tracking / `isNavHidden` stay for
  `NavbarIsland`.
- **CardTrio (Practice)**: pool = `SIGN_LIST` filtered to unlocked.
- **Hard Mode**: pool = `HARD_MODE_LIST` filtered to unlocked.
- `PROBLEM_IDS` (`At (Preposition)`) stays in the Bank but is not learnable,
  so it stays locked.
- Learn does **not** change the global score.

## Entry points

- New protected route `/learn` under `ProtectedRoute`; `meta` via
  `createMeta({ title: "Learn" })`.
- Learn lives **only** on the home card (never in the Navbar menu).
- Home **Learn** button becomes a `Link to="/learn"` (keeps hover sketch
  handlers; clears hover on click like Practice).
- When `hasUnlearnt` is false: the Home Learn button renders as a disabled
  `<button disabled>` (not a Link, no hover handlers/sketch); a direct
  `/learn` visit redirects to `/` (`navigate("/", { replace: true })`) with no
  empty-state screen.
- `/learn` has no pill bar / `NavbarIsland`. It uses the shared
  `NavbarIslandLogo` wordmark: starts at the home unscrolled logo spot and
  glides on mount to rest top-center at the top of the page at the same large
  size (`text-5xl md:text-7xl`), positioned absolute in page flow so it
  scrolls with content. Once the logo lands, the rest of the page fades in
  with the `fadeIn` keyframe (0.5 s). The animation plays only on entering
  `/learn`; `Start` swaps to the question screen instantly. Logo click goes
  home.
- A centered `Exit` ghost link (`btn btn-ghost btn-sm`) sits at the bottom of
  the column on both preview and question screens (below Start / below the 4
  options) and navigates to `/`; no confirm dialog. Leaving discards the
  Phase 1 in-memory session.

## Screens

Adopts PeepoDrink's Study approach and styles (read from
`Desktop/Presto/peepodrink`), without `react-modern-drawer`.

### Page shell

- `min-h-dvh bg-base-300`, top-flushed centered column: logo at the top,
  preview/question content directly below it, no vertical centering (mirrors
  PeepoDrink). The page grows with content.
- No "Learn" heading on either screen — the logo is the page title.

### Preview screen (entering `/learn`)

- A `bg-base-200 rounded-2xl shadow-md p-6` card with heading "You'll learn
  these 10 words" (`text-xl font-semibold`) above a daisyUI `menu w-full`
  list (top to bottom, centered, session order alphabetical), each row a
  hyperlink opening the word's NTU `link` in a new tab — same card/menu
  pattern as the dashboard summary.
- `Start` button (`btn btn-primary`).
- No empty state — when nothing is learnable left, `/learn` redirects home.

### Question screen

- Row of one `PiHandWavingFill` (`text-2xl`) icon per word in the remaining
  session list, in its current order; icons reorder with the shuffle. An icon
  disappears on `Next` after its word is answered correctly (not while the
  drawer is open). Fits mobile at up to 10 icons.
- `ProgressLinear` bar (ported formula): `current` = resolved count, `total` =
  session size, `wrongCount`, `isFinished`;
  `initWidth = ((current + 1) / (total + 1)) * 100`,
  `percent = isFinished ? 100 : initWidth * 0.9 ** wrongCount`;
  `w-60 h-4` rounded track, fill `bg-secondary`, `bg-accent` when
  `!isFinished && wrongCount > 0`, `bg-primary` when finished, 500 ms
  transition. `wrongCount` increments on `Next` of a Wrong drawer.
- Sign via `Card`: `variant="spinner"`, `isSelected` true (GIF loops), no-op
  `handleCardClick`, `isReveal={false}` always, `isCorrect={false}` —
  no card reveal/glow; the drawer is the only feedback. Same sizing as Hard
  Mode: `className="w-9/10 h-60 md:h-96 transition-none cursor-auto"`. No
  GIF preloading; rely on the spinner/static loading state.
- 4 option buttons stacked vertically, PeepoDrink `MyChoice` style
  (`btn btn-secondary w-60`), displaying each word's full `name`.
- Options = the answer + 3 distractors from the **same lesson** (learned or
  not), excluding any entry whose `images.imageAnimated` equals the answer's
  (same-sign twins never appear as distractors). Shuffled per question,
  memoised so they don't shuffle while on the same question.

## Round resolution (PeepoDrink flow)

- Every option click opens a bottom drawer (own component, fixed bottom panel
  `h-60` + dimmed overlay + 300 ms ease-out slide; no library; reduced-motion
  aware). Flat top edge (no rounding), `shadow-2xl`, content anchored to the
  top padding (`p-5 flex flex-col items-center gap-2`); title
  `text-3xl font-semibold`.
- **Correct** (`bg-success`): title "Correct!", line "The word is {name}",
  `InfoButton` for the sign + `Next` button. On the correct option click the
  word id is appended to `learnedIds` and `recentlyLearnt`. On Next: word
  removed from the session list, `wrongCount` reset to 0.
- **Wrong** (`bg-error`): title "Wrong", line "The word is {name}" (the
  correct word), `InfoButton` + `Next` button. On Next: `wrongCount`
  increments, the word stays in the session list, and the remaining list is
  shuffled (any remaining word may come next, including the same one).
- **Finished** (`bg-secondary`): title "Finished", line "The word is {name}",
  `InfoButton` + `Finish` button → navigates to `/dashboard` (the word was
  already appended to `learnedIds`/`recentlyLearnt` on its correct click).
  Shown when the last remaining word is answered correctly.
- Clicking the overlay / Esc triggers the same action as Next/Finish.

## Dashboard (Phase 1)

- Protected `/dashboard` route (`meta` title "Dashboard"), reached only from
  the Finished drawer's `Finish` button (no Navbar menu/Home link).
- `min-h-dvh bg-base-300` + `NavbarIsland isScrolled`; centered column, no
  heading.
- Unlocked count = `getUnlockedSet(learnedIds).length` (starter set ∪ learned
  ids) out of `SIGN_LIST.length` (950).
- Compact daisyUI `radial-progress` ring (4rem, 4px thick) animates 0 →
  percent (~5.4%) over 1 s ease-out on each visit; center `SlotCounter`
  (`text-base font-bold`) counts 0 → unlocked (`duration={1}`, sequential). The
  caption "of {total} words unlocked" (`text-base`) sits beside the ring (same row);
  `ProgressCircular` is shared with Bank (same 4rem size);
  `Home` button (`btn btn-primary`, `Link to="/"`).
- **Recently learnt summary**: Learn writes the session-scoped learnt word
  ids to `localStorage["recentlyLearnt"]` on each correct option click (first
  correct click of a new session replaces the previous list; Exit mid-session
  leaves the partial list); `/dashboard` reads it with
  `useSSRLocalStorage("recentlyLearnt", [])` (display-only, separate from
  `learnedSigns`). When
  non-empty, a `bg-base-200 rounded-2xl shadow-md p-6 w-full max-w-md` card
  sits between the caption and `Home`: heading "You have learnt these {n}
  words" + daisyUI `menu` list in stored order, same row style as the Learn
  preview (centered word + external-link icon, NTU `link` in a new tab).
  Omitted when the key is empty.

## Explicitly not in this change

- No `VERSION_NUMBER` bump and no README changelog/Features edit for now.
- No re-learn mode on completed lessons.
- No Unit/Terrain/Belt/Hairline code returns.
- No score changes in Learn.
- No new icon system; reuse `PiHandWavingFill` from `react-icons/pi`.
