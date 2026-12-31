# Hard Mode — no unlock filter, no practice gate

Date: 2026-12-31
Status: **Implemented** (`v0.11.0`).

Hard Mode currently has two lock layers in
[hard-mode.tsx](../../app/routes/hard-mode.tsx): the practice gate
(`PRACTICE_UNLOCK_COUNT = 10` unlocked words, which also drives the lock on the
Hard Mode item in [NavbarMenu.tsx](../../app/components/NavbarMenu.tsx)) and a
pool filter (`HARD_MODE_LIST.filter(sign => unlockedIds.has(sign.id))`). Unlock
state lives in `learnedIds` (`localStorage`), and Hard Mode never writes to it.

## Decisions

- **Hard Mode ignores unlocked state**: its pool is the full `HARD_MODE_LIST`
  (~1,567 entries), with no `unlockedIds` filter. `learnedIds` is not read in
  Hard Mode.
- **No practice gate for Hard Mode**: playable from the start (even with 0
  unlocked words). The Hard Mode menu item in `NavbarMenu` is always an active
  link (no lock/disabled state), and `/hard-mode` no longer redirects home
  based on `PRACTICE_UNLOCK_COUNT`.
- **"All words" means `HARD_MODE_LIST`**, not literal `SIGN_LIST`: the 1
  `PROBLEM_IDS` entry (At (Preposition), placeholder images) and the 59
  `EXCLUDED_IDS` entries (aliases whose typed answer differs from the sign, e.g.
  Scare → Scared, Feet → Foot; plus placeholder Shall) stay out.
- **CardTrio keeps the 10-word practice gate** on Home (`PracticeLocked`), and
  Learn/Bank unlocking and `learnedIds` are unchanged.
- **Daily goal/streak unchanged**: Hard Mode still calls `advanceDailyGoal` on
  correct answers.

## Out of scope

- Contents of `EXCLUDED_IDS` / `PROBLEM_IDS`.
- The glossary meaning of **Unlocked** (still attaches to Learn/Bank entries).
