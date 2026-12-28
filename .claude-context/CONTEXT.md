# Learn mode — shared understanding

Date: 2026-12-28
Status: **Shared understanding reached (grilling session). No code yet — awaiting plan.**

Supersedes the Learn parts of
[archive/2026-12-14-lesson-tagging-terrain.md](archive/2026-12-14-lesson-tagging-terrain.md).
Units, the Hairline Terrain, the Belt and the HomeChooser stay scrapped. The
`lesson` labels in `app/data/letter*.ts` remain the source of lessons.

## Build phases

- **Phase 1 — Learn mode UI with a fixed session.** `/learn` route; Home
  Learn button as a plain `Link` (not disabled yet). Session hardcoded to the
  first 10 alphabetical `L1L6` words (16 entries), isolated in one
  session-source function. `learnt`/resolved state lives only in the page
  component (no persistence, no `AppContext`); Finish navigates home and
  re-entering shows the same 10 fresh. `StudyProgress`, icon row, looping
  `Card`, 4 same-lesson options, self-built drawer, `InfoButton`. No locking;
  Bank/CardTrio/Hard Mode untouched.
- **Phase 2 — Real state & locking.** `learnedIds` in `AppContext`
  (`useSSRLocalStorage`), appended on correct click. Starter set
  (`L1L3`–`L1L5`) + unlocked helpers; session source becomes earliest lesson
  with unlearnt words → first 10 alphabetical; empty state + disabled Home
  button when nothing is left. Navbar "Reset progress"; Bank locked tiles;
  CardTrio/Hard Mode filtered to unlocked.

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
  Deterministic order; no shuffle of session words.

## Persistence

- `learnedIds: string[]` (bank entry ids) in `AppContext`, backed by
  `useSSRLocalStorage("learnedSigns", [])` — same pattern as `score`.
- A correct answer appends the id immediately (leaving mid-session keeps
  already-learnt words).
- "Reset progress" item in the Navbar menu (beside "Reset score") with the
  same `confirm()` guard; clears learned ids back to the starter set only.
- Shared helper(s) derive the unlocked set / `hasUnlearnt` so Learn, Bank,
  CardTrio and Hard Mode agree.

## Unlocking elsewhere

- **Bank**: all entries still listed. Locked entries are visibly locked —
  dimmed/grayscale with a small lock icon, clicking does nothing (no GIF, no
  link). Unlocked entries behave as today. The coverage bar stays as is.
- **CardTrio (Practice)**: pool = `SIGN_LIST` filtered to unlocked.
- **Hard Mode**: pool = `HARD_MODE_LIST` filtered to unlocked.
- `PROBLEM_IDS` (`At (Preposition)`) stays in the Bank but is not learnable,
  so it stays locked.
- Learn does **not** change the global score.

## Entry points

- New protected route `/learn` under `ProtectedRoute`.
- Learn lives **only** on the home card (never in the Navbar menu).
- Home **Learn** button becomes a `Link to="/learn"` (keeps hover sketch
  handlers; clears hover on click like Practice).
- When `hasUnlearnt` is false: the Home Learn button renders as a disabled
  button (not a Link, no hover sketch); a direct `/learn` visit shows the
  empty state.

## Screens

Adopts PeepoDrink's Study approach and styles (read from
`Desktop/Presto/peepodrink`), without `react-modern-drawer`.

### Preview screen (entering `/learn`)

- Heading "Learn", no lesson label.
- Line like "You'll learn these 10 words" + the session's words as text-only
  chips/list in session order (alphabetical).
- `Start` button (`btn btn-primary`).
- **Empty state** (no learnable words left): message such as "You've learnt
  every word currently in the bank" + a button back home.

### Question screen

- Row of one `PiHandWavingFill` icon per unresolved session word above the
  bar; one disappears when its word is answered correctly. Wrong answers keep
  the icon. Sized to fit mobile.
- `StudyProgress` bar (ported formula): `current` = resolved count, `total` =
  session size, `wrongCount`, `isFinished`;
  `initWidth = ((current + 1) / (total + 1)) * 100`,
  `percent = isFinished ? 100 : initWidth * 0.9 ** wrongCount`;
  `w-60 h-4` rounded track, fill `bg-secondary`, `bg-accent` when
  `!isFinished && wrongCount > 0`, `bg-primary` when finished, 500 ms
  transition.
- Sign via `Card`: `variant="spinner"`, `isSelected` true (GIF loops), no-op
  `handleCardClick`, `cursor-auto`, `isReveal={false}` always,
  `isCorrect={false}` — no card reveal/glow; the drawer is the only feedback.
- 4 option buttons stacked vertically, PeepoDrink `MyChoice` style
  (`btn btn-secondary w-60`), displaying each word's full `name`.
- Options = the answer + 3 distractors from the **same lesson** (learned or
  not), excluding any entry whose `images.imageAnimated` equals the answer's
  (same-sign twins never appear as distractors). Shuffled per question,
  memoised so they don't shuffle while on the same question.

## Round resolution (PeepoDrink flow)

- Every option click opens a bottom drawer (own component, fixed bottom panel
  + dimmed overlay + slide transition; no library).
- **Correct** (`bg-secondary`): title "Correct!", line "The word is {name}",
  `Next` button + `InfoButton` for the sign. On Next: word marked learned,
  removed from the session list, `wrongCount` reset to 0.
- **Wrong** (`bg-accent`): title "Wrong", line "The word is {name}" (the
  correct word), `Next` button + `InfoButton`. `wrongCount` increments; on
  Next the word stays in the session list and the remaining list is shuffled
  (a different sign may come next).
- **Finished** (`bg-primary`): title "Finished" (session complete), `Finish`
  button only (no info button) → navigates home (`/`). Shown when the last
  remaining word is answered correctly.
- Clicking the overlay / Esc triggers the same action as Next/Finish.

## Explicitly not in this change

- No `VERSION_NUMBER` bump and no README changelog/Features edit for now.
- No re-learn mode on completed lessons.
- No Unit/Terrain/Belt/Hairline code returns.
- No score changes in Learn.
- No new icon system; reuse `PiHandWavingFill` from `react-icons/pi`.
