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
`261216-letterM`, `261216-letterM2` for the second batch of that letter that
day — a continuation chunk or a re-run — or `261216-missing` for a
**Missing Word** batch; other letter-less batches use a short descriptive
suffix.
_Avoid_: folder name, session

**Letter batch**:
A **Batch** that adds up to 30 **Remaining Words** of one letter — the letter
of the first **Remaining Word** after the **Frontier** — in site order. A
letter may take several Letter batches (`letterN`, `letterN2`, …) and counts
as covered once none of its words remain. Missing Word batches are not capped.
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
`(Numeral)` ↔ `numeral`, `(Month)` ↔ `month`, `(Job)` ↔ `job`. A suffix
without its tag, or a tag without its suffix, is a bug — except `(Brand)`,
which stays in the name as a sense label and carries no tag.

- `place` — a named location: district, estate, city, landmark or venue.
- `country` — a country.
- `animal` — an animal.
- `numeral` — a number word.
- `month` — a month of the year.
- `job` — an occupation, readable as "works as a ___". Everyday-sense person
  nouns (`Buyer`, `Clown`) and roles or titles (`Boss (Noun)`, `King`) are not
  jobs; `Grocer`, `Hawker` and `Cashier` are occupations deliberately left
  unlabelled.

_Avoid_: tag without suffix, suffix without tag

## Learning and unlocking

**Bank entry**:
One labelled row in the Bank: a word, its chosen sign recording, and any
sense labels. Lesson labels, locking and unlocked state attach to a Bank entry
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
The user-facing grouping of bank entries by **Lesson label**: one Unit per
distinct label, numbered from 1 in curriculum order (`L1L3` is Unit 1, `L1L4`
is Unit 2, …; the extra-word labels `L1L99`, `L2L99`, `L3L99` are ordinary
Units). A Unit's progress counts its **Unlocked** entries out of all its
entries. Any Unit with locked entries can be started in any order; the
**Upcoming lesson**'s Unit is the Learn page's default next lesson.
_Avoid_: lesson, chapter, module

**Topic**:
The user-facing grouping of bank entries by **Tag**: one Topic per tag, named
after it with a capital — `Animal`, `Country`, `Job`, `Month`, `Numeral`,
`Place`. A Topic's progress counts its **Unlocked** entries out of all its
entries. Any Topic with locked entries can be started in any order. A Topic
is played exactly like a **Unit** — a **Learn session** drawn from its locked
entries — but its entries span many Units, and unlocked state is shared with
them.
_Avoid_: category, theme

**Upcoming lesson**:
The earliest **Lesson label** in curriculum order — `L1L3` … `L1L11`, `L1L99`,
`L2L1` … `L2L10`, `L2L99`, `L3L1` … `L3L10`, `L3L99` — that still has at least
one locked bank entry.
_Avoid_: next unit, current lesson

**Unlocked**:
A bank entry the user has answered correctly in Learn; every other entry is
**Locked**. A fresh user has nothing unlocked. Unlocked state attaches to the
**Bank entry**, not to its recording: two entries sharing one sign are
unlocked separately. Stored as the user's progress.
_Avoid_: learned sign, available, open, ticked

**Learn session**:
A run of up to ten words drawn from a **Unit** or a **Topic**: its locked
entries in alphabetical order by name, first up to ten of them (all of them
if fewer remain). A session never crosses into another group, so a group with
more locked entries than that takes several sessions. It ends when every word
in it is unlocked; a wrong answer leaves the word locked and in the session,
to return later in the same session. The **Upcoming lesson**'s Unit is the
default next session.
_Avoid_: lesson, round

## Streaks

**Streak**:
The count of consecutive local calendar days on which the user has earned the
**Daily goal**. Earned at most once per calendar day; a day with no earned
goal breaks the streak (back to 0); wrong answers never reduce it. Persists
per device; independent of unlocked words.
_Avoid_: score, points

**Daily goal**:
The qualifying activity that earns the day for the **Streak**: finishing a
**Learn session**, or five correct answers in CardTrio and Hard Mode
combined. A finished Learn session earns the day directly, filling the
day's five-step progress regardless of how many correct answers came before.
_Avoid_: target, quota
