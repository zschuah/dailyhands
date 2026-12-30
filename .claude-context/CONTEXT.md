# Everything starts locked — Unlocked is Learned, practice gates at 10 words

Date: 2026-12-30
Status: **Agreed, not implemented.**

Problem: the Starter unit (`L1L3`, 21 words) is unlocked for every user so
Practice, Bank and Hard Mode are playable before any learning. That keeps two
overlapping sets (**Learned** vs **Unlocked**), two ProgressCircular labels
("learnt" on Learn, "unlocked" on Bank), and lets a fresh user play games with
words they were never taught. Decision: collapse the model — a word is
**Unlocked** iff the user answered it correctly in Learn; practice content
gates at 10 unlocked words (one Learn session).

## Decisions

- **Unlocked = Learned. No Starter unit.** Delete `STARTER_LESSON` and the
  starter clause from `getUnlockedSigns` ([learnSession.ts](app/utils/learnSession.ts));
  a fresh user has nothing unlocked. `learnedIds` stays the stored progress;
  "Unlocked" is the canonical term. Glossary updated: **Starter unit** and
  **Learned sign** removed, **Unlocked** redefined, Unit / Upcoming lesson /
  Learn session now say unlocked/locked.
- **ProgressCircular unified.** Remove the `label` prop; hardcode "unlocked"
  (text and `aria-label`). Both Learn and Bank pass the unlocked count
  (`getUnlockedIds(learnedIds).size`) and `SIGN_LIST.length`; Learn's
  "learnt" wording disappears. Learn still computes the upcoming unit from
  `learnedIds`.
- **Practice threshold = 10 unlocked words** (one `SESSION_SIZE` Learn
  session; define a named constant rather than reusing SESSION_SIZE by
  accident).
- **Home is unchanged above the fold.** Practice button stays enabled (no
  disabled state), the "Scroll down to practice!" prompt always shows, and
  the U2 armed behaviour stays. The only effect of <10 unlocked is in the
  game section below the hero: `<CardTrio />` is replaced by the shared
  locked placeholder.
- **Shared locked placeholder component**, used on Home's game section
  (<10 unlocked) and on `/hard-mode` (<10 unlocked, or ≥10 unlocked but the
  `HARD_MODE_LIST` filter leaves the pool empty — then show a fallback line
  like "No unlocked words available for this mode yet" instead of the
  progress). Content: lock icon, heading ("Practice unlocks at 10 words" on
  Home; Hard Mode-specific heading on `/hard-mode`), progress line
  `X of 10 words unlocked`, and a "Go to Learn" button/link to `/learn`.
- **Hard Mode gating.** `/hard-mode` renders the placeholder when gated or
  when its filtered pool is empty (it currently crashes at 0 unlocked). The
  navbar menu's Hard Mode row stays visible but is a disabled, non-clickable
  row: `PiSkullFill` + "Hard Mode" + a trailing `PiLockFill`, muted/disabled
  styling; it becomes the normal `NavLink` at ≥10 unlocked. No unlock-rule
  text in the menu.
- **Bank unchanged except terminology already consistent**: all entries locked
  until unlocked; "See unlocked only" filter and "Learn to unlock it." overlay
  stay. NavbarMenu "Reset Learn" still clears `learnedIds` to `[]` (now
  re-locks everything).
- **Version**: bump `VERSION_NUMBER` to `v0.9.5`. No README changelog line.

## Notes

- No implementation edits made during grilling; awaiting Plan mode.
- Expected files: [learnSession.ts](app/utils/learnSession.ts),
  [ProgressCircular.tsx](app/components/ProgressCircular.tsx),
  [learn.tsx](app/routes/learn.tsx), [bank.tsx](app/routes/bank.tsx),
  [home.tsx](app/routes/home.tsx), [CardTrio.tsx](app/components/home/CardTrio.tsx)
  (consumers), [hard-mode.tsx](app/routes/hard-mode.tsx),
  [NavbarMenu.tsx](app/components/NavbarMenu.tsx), new placeholder component,
  [constants.ts](app/utils/constants.ts).
