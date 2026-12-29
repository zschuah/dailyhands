# Learn restructure — Units hub, unit pages, dashboard removal

Date: 2026-12-29
Status: **Base flow implemented; 2026-12-29 refinements (UI + Starter unit)
agreed, not implemented.**

Problem: `/learn` currently opens straight into a preview of the next 10-word
session, and `/dashboard` is a separate progress page. The aim is to make
`/learn` a browsable hub of all **Units**, give each Unit its own page, and
fold the dashboard into that flow.

## Decisions

- **Units are the user-facing grouping of lesson labels.** 32 Units derived by
  sorting the distinct lesson labels in curriculum order: Unit 1 = `L1L3`,
  Unit 2 = `L1L4`, …, Unit 10 = `L1L99`, … Unit 32 = `L3L99`. URL uses the
  positional number: `/learn/unit-1` (accept that numbers shift if a new
  lesson label is ever inserted). The extra-word labels (`L1L99`, `L2L99`,
  `L3L99`) are ordinary numbered Units with no "Extra words" label.
- **Sequential teaching, free browsing.** Only the **Upcoming lesson**'s Unit
  can be started; every Unit page is still viewable. On `/learn`, one Start
  button sits at the top, above the unit grid, not on the unit tiles.
- **Starter unit = Unit 1 (`L1L3`) only.** Its 21 words are always unlocked
  from the start so Practice, Bank and Hard Mode are playable before any
  learning, but it is **not** treated as known: it is the first Upcoming Unit
  taught in Learn. Units 2–3 (`L1L4`, `L1L5`) are no longer starter and are
  locked like the rest until learned in sequence. Existing learned signs keep
  their state.
- **Start button states (minimal)**: on `/learn` the top button reads
  "Start Unit N" (fresh upcoming unit) or "Continue Unit N" (partially
  learnt), and is hidden when every Unit is complete. On `/learn/unit-N`, the
  upcoming Unit shows "Start"/"Continue" as a `btn btn-primary`; completed
  Units show a "Completed" indicator; future Units show no Start.
- **Sessions stay 10 words.** Each Start teaches the next up-to-10 unlearnt
  words in the Unit (alphabetical, then shuffled); a larger Unit takes several
  sessions. Finish returns to the Unit page, where Start/Continue resumes the
  remainder.
- **`/learn` page**: uses `NavbarIsland` (standard chrome). Drop the previous
  bespoke logo drop-in + 700ms delayed content reveal. Top shows the overall
  `ProgressCircular` (unlocked / `SIGN_LIST.length`, same as dashboard's),
  then the single Start/Continue Unit N button, then a **responsive grid of
  Unit 1–32** (no level headings): 3 columns on mobile, 5 from `sm` up, inside
  the existing `max-w-md` container (compact tiles). Each tile shows "Unit N"
  and, for incomplete Units, a DaisyUI `progress` bar (learned / total in
  Unit); a completed Unit (all words learned) replaces the bar with a tick
  icon in the bar's slot (same height so tiles stay aligned). No upcoming or
  lock styling; every tile is clickable to `/learn/unit-N` (locked Units stay
  viewable and simply have no Start). `/learn` never redirects when everything is
  learnt — it stays accessible as the progress overview; Home's Learn button
  is always enabled (drop the `hasUnlearnt` disable).
- **`/learn/unit-N` page**: "Back" button (`btn btn-secondary`, links to
  `/learn`) sits side by side with Start/Continue in a flex row directly above
  `WordMenuCard`, Back on the left and Start/Continue on the right; the
  Completed badge sits above the progress bar instead, and a completed Unit
  page omits the progress bar entirely (heading → Completed → [Back] →
  WordMenuCard); incomplete Units keep the unit-progress bar using DaisyUI
  `progress` (not `ProgressLinear`); `WordMenuCard` listing all words
  in the Unit with **learned** words marked (not merely unlocked);
  Start/Continue is `btn btn-primary` (distinct from Back), and a future
  Unit's page shows words and progress with no Start.
- **Session is in-page state on `/learn/unit-N`**, not a separate route:
  Start swaps the overview for the session view; Finish swaps back; Exit
  returns to the unit overview abandoning the session. `/learn`'s Start
  navigates to `/learn/unit-N` with an auto-start flag (router state) so the
  lesson begins immediately. Keep the existing 500ms fade transitions and
  session start fade-in. `ProgressLinear` stays strictly the in-session bar.
- **End-of-session drawer**: always the generic "Session complete!" (not
  unit-specific congratulations); Finish goes to the Unit page. The Unit page
  shows whether the Unit is now complete.
- **Dashboard removed**: delete `/dashboard` route/file. Drop "Recently learnt
  words" and the `recentlyLearnt` localStorage key (writes in `learn.tsx`,
  reset in `NavbarMenu.tsx`).
- **Navbar menu**: add a Learn entry linking to `/learn` (alongside Home,
  Bank, Hard Mode).

## Notes

- `ProgressCircular` differs by page: `/learn` counts **learned** words and
  reads "of 951 words learnt" (fresh user 0 of 951); Bank counts **unlocked**
  (Starter unit + learned) and reads "of 951 words unlocked" (fresh user 21 of
  951). `ProgressCircular` gets an optional label/noun prop defaulting to
  "unlocked". Per-Unit bars, Completed ticks, the upcoming-Unit gate, and
  WordMenuCard marking are **learned**-based (Unit 1 = 0/21 at start). Practice
  (CardTrio) and Hard Mode pools stay unlocked-based.
- Glossary updated: new **Unit** term; **Starter unit** (Unit 1 only, always
  unlocked but still taught first), **Unit** progress (learned-based),
  **Upcoming lesson** (no starter exclusion), **Learned sign**, **Unlocked**,
  and **Learn session** adjusted.
- Base implementation done: README Features updated (Dashboard removed),
  `VERSION_NUMBER` bumped to `v0.9.0`, changelog line added.
- Open: whether positional unit numbering warrants an ADR (trade-off against
  stable lesson-label URLs).
