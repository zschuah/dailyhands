# Topics — tagged words on the Learn page

Date: 2027-01-01
Status: **Shared understanding reached** (grilling done; no edits yet).
ADR: [0002-topics-from-tags-and-free-choice-groups.md](adr/0002-topics-from-tags-and-free-choice-groups.md).

## Data cleanup

- **Remove the `*` marker** next to tagged words in the Bank
  ([BankButton.tsx](../../app/components/bank/BankButton.tsx):138-139). Tags
  stay as data; after this they no longer surface anywhere in the app UI
  (the dev-only `TAGS:` line in [bank.tsx](../../app/routes/bank.tsx) stays).
- **Drop the `brand` tag**: delete `tags: ["brand"]` from the 5 entries
  (`Facebook (Brand)`, `Grab (Brand)`, `Instagram (Brand)`,
  `Mcdonald's (Brand)`, `Youtube (Brand)`). Names keep `(Brand)`. The batch
  editor's tag chips read existing tags, so the brand chip disappears on its
  own.
- Remaining tags and counts: place 83, animal 66, country 46, job 36,
  numeral 28, month 12. Every tagged entry has exactly one tag and the
  `(Tag)` suffix in its name.

## Topics on the Learn page

- **One Topic per remaining tag**, named after the tag in the singular with a
  capital, matching the word suffix: **Animal, Country, Job, Month, Numeral,
  Place**.
- **Topic = a group of `SIGN_LIST` entries carrying the tag**, played exactly
  like a Unit: page at `/learn/topic/<tag>` (Units at `/learn/unit/<number>`),
  header is the topic name,
  progress bar, Start/Continue when it has locked entries, Completed badge
  with no replay, `WordMenuCard` list. Session = first up to 10 locked words
  alphabetically (shuffled when played); options drawn from the topic's own
  words; wrong answer keeps the word locked and in the session; finishing
  earns the daily goal. Invalid slug redirects to `/learn?tab=topics`.
- **Tabs on `/learn`**: labels **Units** / **Topics**; `/learn` is Units,
  `/learn?tab=topics` is Topics. Overall circular progress shows on both
  tabs. The primary **Start/Continue Unit N** button shows only on the Units
  tab and targets the Upcoming lesson's Unit. Topic cards open the topic page
  (no auto-start); a Topic lesson's Back link returns to
  `/learn?tab=topics`.

## Free-choice

- **Topics are free-choice**: no gating by unit order.
- **Units are free-choice too**: any Unit with locked entries can be started
  at any time; the Start button on a Unit page shows whenever it has locked
  entries. The Upcoming lesson is now only the default target of the primary
  button.
- **Unlocked is one shared state per Bank entry**: a word unlocked through a
  Topic is unlocked in its Unit too, and vice versa.

## Glossary changes

- `Tag`: `brand` removed; `(Brand)` is an explicit exception to the
  suffix ↔ tag invariant.
- `Topic`: added.
- `Unit`: free-choice; Upcoming lesson is the default next lesson.
- `Learn session`: drawn from a Unit or a Topic.

## Topics tab layout (grilling 2027-01-01)

- Each Topic occupies one full row: topic name on the left, progress bar
  below it at full card width. When complete the bar is hidden and a green
  tick sits right beside the topic title (Unit tiles keep replacing the bar
  with the tick). Same card look
  (bg-base-200, rounded-2xl, shadow-md), whole row clickable via the name
  link's `after:absolute inset-0`. Units grid unchanged.
- List is a single column `w-full max-w-md` (same width as the Units grid, so
  nothing shifts when switching tabs).
- No word counts or new information in the row; same info as a Unit card.

## Out of scope / unchanged

- Bank search, locking visuals, `PROBLEM_IDS` / `EXCLUDED_IDS`.
- Hard Mode, CardTrio, the 10-word practice gate, streak rules.
- Tag assignments other than removing `brand`.
