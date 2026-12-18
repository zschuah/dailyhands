# DailyHands Sign Bank

The sign data, its coverage of the NTU SgSL index, and the letter-by-letter
process for extending it.

## Language

**Coverage**:
The NTU site words the bank reaches, counted from `Able` up to the last covered
word; expected to be one contiguous prefix. Counted in site words by stored
`link`, not in bank entries: several entries may share one word.
_Avoid_: progress, count

**Frontier**:
The last site word the bank reaches; where the covered prefix ends.
_Avoid_: range end

**Remaining Word**:
An NTU site word after the **Frontier** that the bank has no entry for yet; the
pool a **Batch** draws from. Counted by word: one word may offer several
**Variants**.
_Avoid_: target, pending word

**Batch**:
One extension run, from its remaining words through data insertion, identified
by a **Batch id**.
_Avoid_: phase, job

**Batch id**:
The label of a **Batch**, prefixed with the date it was started as `YYMMDD-`:
`261216-letterM`, `261216-letterM2` for a re-run, or `261216-missing` for a
**Missing Word** batch; other letter-less batches use a short descriptive
suffix.
_Avoid_: folder name, session

**Letter batch**:
A **Batch** that adds every remaining word of one letter — the letter of the
first **Remaining Word** after the **Frontier**.
_Avoid_: alphabet, letter file

**Missing Word**:
A site word inside **Coverage** with no bank entry; a mistake, not planned work.
Expected to be none.
_Avoid_: gap, hole

**Insertion**:
A reviewed **Remaining Word**: chosen name, image base and tags, plus one chosen
**Variant**, ready to become a bank entry.
_Avoid_: card, target

**Variant**:
One recording of a site word. A word may have several; the chosen **Variant**
supplies the GIF and Step 1 still.
_Avoid_: option, version, sign alias

**Word alias**:
Two or more words the bank represents with one sign: `Feet`, `Foot` and
`Foot (Unit)` share the same sign, `Belief` shares `Believe`'s, and `Film`
shares `Cinema`'s. An index word covered this way with no link of its own counts
as covered, not missing.
_Avoid_: duplicate, site-word alias, entry alias

**Preview**:
The current **Batch**'s downloaded **Variant** GIFs and Step 1 stills.
_Avoid_: assets, images

**Upload set**:
The current **Batch**'s files ready for ImageKit.
_Avoid_: optimised, output

**Tag**:
The metadata pairing an entry's parenthetical sense label with its `tags`
array: `(Place)` ↔ `place`, `(Country)` ↔ `country`, `(Animal)` ↔ `animal`,
`(Numeral)` ↔ `numeral`, `(Month)` ↔ `month`, `(Job)` ↔ `job`, `(Brand)` ↔
`brand`. A suffix without its tag, or a tag without its suffix, is a bug.

- `place` — a named location: district, estate, city, landmark or venue.
- `country` — a country.
- `animal` — an animal.
- `numeral` — a number word.
- `month` — a month of the year.
- `job` — an occupation, readable as "works as a ___". Everyday-sense person
  nouns (`Buyer`, `Clown`) and roles or titles (`Boss (Noun)`, `King`) are not
  jobs; `Grocer`, `Hawker` and `Cashier` are occupations deliberately left
  unlabelled.
- `brand` — a named company, product or platform.

_Avoid_: tag without suffix, suffix without tag

## Learning and unlocking

**Bank entry**:
One labelled row in the Bank: a word, its chosen sign recording, and any
sense labels. Lesson labels, locking and learned state attach to a Bank entry
— not to the recording — even when two entries share one sign.
_Avoid_: card, tile, sign row

**Lesson label**:
The `L{level}L{lesson}` marker of a word's place in the class curriculum, e.g.
`L1L3` for Level 1 Lesson 3 — internal teacher-facing metadata stored on
`SignProps.lesson`; the user-facing grouping is the **Unit**. Where the class
glossary lists a word more than once, the earliest lesson applies. A word
absent from the class glossary either inherits the lesson of its glossary
match — exact, **Similar word**, or alias — or is placed at a chosen level
with lesson `99` (`L1L99`, `L2L99`, `L3L99`), which sorts after that level's
lessons and before the next level.
_Avoid_: tag, level tag, priority, unit

**Similar word**:
A bank word denoting the same thing as a **Class glossary** word in another
form — inflection, reordered compound, clipping or rename (e.g. `Appoint` /
`Appointment`, `Allergy (Food)` / `Food allergy`, `Hamburger` / `Burger`,
`International Week of Deaf People` / `International Week of the Deaf`). It
inherits that glossary word's **Lesson label**. Merely sharing a root is not
enough: `Hear` / `Hearing` and `Foot (Unit)` / `Foot` are different entries
and stay **Extra words**.
_Avoid_: related word, root match

**Class glossary**:
The ordered list of words taught in the physical classes (`glossary.csv`),
grouped by level and lesson; the source of lesson labels.

**Extra word**:
A bank entry with no **Class glossary** match (exact, **Similar word**, or
alias); labelled `L1L99`, `L2L99` or `L3L99` at a chosen level.
_Avoid_: untagged word, unmatched word

**Unit**:
The user-facing grouping of Bank entries, numbered `Unit 1` through `Unit 36`
in curriculum/Terrain order. Every Bank entry belongs to exactly one Unit:
named lessons map one-to-one, while each extra-word lesson (`LxL99`) is split
across that level's remaining Units (3 for Level 1, 2 each for Levels 2 and
3) by frozen first-letter ranges: a word joins the Unit whose letter range
contains its first letter, and new words slot in the same way without moving
existing assignments. **Lesson labels** remain internal teacher metadata.
_Avoid_: lesson, study, stage

**Completed unit**:
A Unit whose learnable entries are all unlocked; starter Units 1–2 are
completed from the start.
_Avoid_: finished lesson, done

**Current unit**:
The earliest Unit in Terrain order that still has locked entries.
_Avoid_: active lesson, next lesson

**Belt**:
The one-pass word-preview view for a Unit: a block sends the Unit’s learnable
words one at a time as blank envelopes along a belt into a tray of five, runs
once automatically on opening, then rests until the viewer goes back to the
Terrain.
_Avoid_: lesson belt, filmstrip

**Starter set**:
The bank entries every user has unlocked from the start: those labelled
`L1L3` and `L1L4` (Units 1–2). Derived from the lesson labels, not stored per
user.
_Avoid_: initial 50, default signs

**Learned sign**:
A bank entry the user has ticked in Learn. Stored as the user's progress;
combined with the starter set to give the unlocked set.
_Avoid_: unlocked

**Unlocked**:
A bank entry in the starter set or the user's learned signs. Every other
entry is **Locked**. An entry sharing a recording with an unlocked entry is
still locked or unlocked on its own.
_Avoid_: available, open

**Learn session**:
A run of up to five words drawn when a Unit’s Belt opens: five random locked
learnable entries of that Unit (or all of them if fewer remain), or five
random learnable entries for re-learn on a completed Unit. The Belt previews
the same subset; ticking an entry unlocks it and crossing leaves it locked.
_Avoid_: lesson, round
