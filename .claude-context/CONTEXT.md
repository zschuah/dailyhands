# Replace score with a daily Streak

Date: 2026-12-30
Status: **Agreed, not implemented.**

Problem: the point `score` (CardTrio ±points, Hard Mode ±points, shown in the
Navbar island with up/down arrows, reset via "Reset Practice") doesn't help the
user experience. Replace it entirely with a daily **Streak**: a habit signal
that ticks up when the user earns the day by learning or practising, shown as
a flame counter in the Navbar island, with a RoughJS fire celebration overlay.

## Decisions

- **Streak = consecutive local calendar days with an earned Daily goal.**
  - Local device date (`YYYY-MM-DD`, not UTC); no server/timezone concept.
  - Earned at most once per calendar day; further qualifying activity that day
    does nothing to the count.
  - A missed day breaks it: next qualifying activity starts again at 1; display
    is 0 while broken.
  - Wrong answers never reduce the streak or the day's progress counter.
- **Persistence (localStorage, same useSSRLocalStorage pattern):** streak
  count, `lastStreakDate` (local `YYYY-MM-DD`), and today's goal progress
  `{ date: YYYY-MM-DD, correct: n }`. Display derived on read: `lastStreakDate
  === today` → count + full ring; `=== yesterday` → count + today's progress;
  older/never → 0 + today's progress. Progress self-resets by date comparison;
  no midnight timer.
- **Qualifying activity (Daily goal):**
  - **Learn:** finishing a Learn session (every word in the session unlocked)
    earns the day directly — fills the 5-step ring regardless of its current
    progress. Mid-session Exit does not count.
  - **Practice (CardTrio) and Hard Mode:** one shared daily counter of correct
    answers across both games; each correct reveal adds 1; the 5th earns the
    day. Wrong answers add 0 and reset nothing. Count changes at the moment
    of the qualifying answer; celebration overlay is shown on the following
    Next/Finish press (see overlay).
- **Navbar island display:** replace the score's `PiBarbell` + SlotCounter +
  up/down arrows with `PiFireFill` wrapped by a 5-segment progress ring
  (always visible, empty track at 0/5, segments fill per correct answer, full
  for the rest of the day once earned — via 5 correct answers or a completed
  Learn session — resets empty on local date change). SlotCounter keeps
  showing the streak count. Remove the `TiArrowSortedUp/Down` arrows.
- **Score removal:** remove `score`/`setScore` from AppContext (and stop
  writing the `"score"` localStorage key; stale old key harmless), remove
  all ±points arithmetic in CardTrio and Hard Mode (keep correctness/reveal
  state such as `isScored` for disabling inputs), and remove "Reset
  Practice" from NavbarMenu. "Reset Learn" stays, clearing `learnedIds` only
  — it does not touch streak, `lastStreakDate`, or daily progress.
- **Celebration overlay:**
  - Trigger: every time the streak increments (once per earned day; not on
    days already earned), shown **after the result is acknowledged**: on the
    Next press after the qualifying CardTrio/Hard Mode round, and on
    Finish (or backdrop/Escape on the finished drawer) of the completed Learn
    session. Never covers the answer reveal / "Session complete!" drawer.
  - Visual: full-screen dimmed backdrop (`bg-black/60` or similar) + large
    self-drawing RoughJS fire sketch (~280–320px canvas; new `roughFire.ts`
    paths/palette + `FIRE_SKETCH` spec in `specs.ts`, derived from
    `app/assets/fire.webp`, same pen-trace + hachure-fill reveal as Home).
    Text below: big heading `{count}-day streak!` (replaces "Streak extended!"
    and the smaller duplicate count line) + "Tap anywhere to continue."
    Screen-reader dialog/aria-live label.
  - Dismiss: tap/click anywhere or Escape; no auto-dismiss — it stays until
    dismissed. Under `prefers-reduced-motion`, show the finished sketch
    statically.
- **Disclaimer:** not in the overlay (overlay copy is "Tap anywhere to
  continue."); the existing "Progress is only stored on this device." lines on
  Learn and Bank stay as they are.

## Notes

- Glossary updated: **Streak** and **Daily goal** added (new Streaks section);
  score is no longer a domain term.
- Kept as permanent features: clicking the flame/ring in the Navbar island
  previews the celebration overlay; Navbar menu has "Reset Streak" (clears
  streak count, last earned date, and today's progress).
- Architecture: new `app/hooks/useStreak.ts` owns all streak state and
  actions — the `"streak"` localStorage state, `activeCelebration` state,
  `getStreakDisplay` derivation, `advanceDailyGoal(steps = 1)` (transition
  implemented directly in the hook; no pure `advanceDailyGoal` in `streak.ts`),
  and `resetStreak` — returning `{ streakCount, ringProgress,
  advanceDailyGoal, resetStreak, activeCelebration, setActiveCelebration }`.
  `streak.ts` keeps only the shared vocabulary/helpers: `DAILY_GOAL_CORRECT`,
  `StreakData`/`DEFAULT_STREAK`, date helpers, `getStreakDisplay`.
  `AppProvider` calls `useStreak()` once and spreads it into the existing
  context; consumers and `AppContextType` are unchanged.
- One action, `advanceDailyGoal(steps = 1)`: Practice/Hard Mode call it with
  the default 1; Learn calls `advanceDailyGoal(DAILY_GOAL_CORRECT)` on Finish.
  Neither stores the answered word.
- Home extra: tapping the DailyHands logo on Home disarms the armed button
  (same reset as cancelling; no-op if nothing armed), leaving the logo's
  scroll-to-top/navigate behaviour unchanged.
- Increment timing: Practice/Hard Mode record progress and show the overlay
  immediately when the qualifying correct answer is revealed (no need to
  press Next); Learn records the day and shows the overlay together when
  Finish (or backdrop/Escape on the finished drawer) is pressed — closing the
  drawer without Finish does not earn the day.
- Version: bump `VERSION_NUMBER` to `v0.10.0` and add README changelog line
  `- v0.10.0: Replaced score with a daily streak and fire celebration`.
- Expected files: [AppContext.tsx](app/context/AppContext.tsx),
  [NavbarIsland.tsx](app/components/NavbarIsland.tsx),
  [NavbarMenu.tsx](app/components/NavbarMenu.tsx),
  [CardTrio.tsx](app/components/home/CardTrio.tsx),
  [hard-mode.tsx](app/routes/hard-mode.tsx),
  [learn-unit.tsx](app/routes/learn-unit.tsx), new streak util/context and
  overlay component, new roughjs fire spec + sketch component,
  [constants.ts](app/utils/constants.ts), [README.md](README.md).
- No implementation edits made during grilling; awaiting Plan mode.
