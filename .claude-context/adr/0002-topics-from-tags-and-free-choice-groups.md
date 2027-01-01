# Topics from tags, and Units and Topics are free-choice

The Learn page grouped words only by **Unit** (curriculum order), and only the
**Upcoming lesson**'s Unit could be taught next. The Bank already carried
**Tags** (`animal`, `country`, `job`, `month`, `numeral`, `place`) on 271
entries, used only as a `*` marker and invisible to learners. We decided to
turn each tag into a **Topic** — a lesson on its tagged words, listed on a
second Learn tab — and to drop the ordering gate for both Units and Topics:
any group with locked entries can be started at any time, sharing one
**Unlocked** state per Bank entry. The Upcoming lesson stays only as the
default target of the Learn page's primary button.

Topics reuse the tags rather than introduce a new curation layer, so one
word labelled `(Animal)` automatically belongs to the `Animal` topic and tag
curation (already part of the sign-bank batch workflow) feeds learning for
free. The `brand` tag was dropped instead of becoming a topic: a handful of
company names did not make a lesson, and their `(Brand)` names still carry
the sense label.

## Considered Options

- **Gate Topics by unit order** (startable only once all their words' Units
  are reached, or draw only from teachable words): keeps the strict
  curriculum rail, but makes Topics a re-skin of the rail and forces a fuzzy
  "topic readiness" rule. Dropped.
- **Keep Units gated, make only Topics free-choice**: inconsistent — the two
  tab grids would behave differently for no user-visible reason. Dropped;
  opening Units too also simplified the rule to one sentence and removed the
  `isUpcoming` guard on the Unit Start button.
- **Plural / friendly topic names** (`Numbers`, `Places`): clearer for
  `numeral`, but disagrees with the `(Numeral)` suffix printed on every word
  in the topic. Topic names match the capitalised tag instead.
- **A separate topic taxonomy** independent of Tags: more editorial freedom,
  but duplicates curation and would drift from the sense labels on names.
- **Replayable completed groups**: rejected; completed Units already have no
  replay, and Topics follow the same rule.

## Consequences

- A learner can unlock words ahead of the curriculum through a later Unit or
  a Topic; `getUpcomingUnit` already skips words that are unlocked, so the
  default button and the "Upcoming lesson" definition need no change.
- A unit's locked count can drop without the user ever opening that Unit's
  page (words unlocked via a Topic), which is intended.
- `(Brand)` is now an explicit exception to the glossary's rule that every
  parenthetical suffix has a matching tag.
- Removing the `*` marker leaves tags with no visible presence in the app UI;
  the Bank does not gain a tag filter or tag display.
- The batch editor derives its tag chips from existing data, so `brand`
  vanishes from the chips automatically; the Supabase `signs` table picks up
  the removed tags on the next Update Signs sync.
