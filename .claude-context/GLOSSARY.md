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
The label of a **Batch**: `letterM`, `letterN`, `letterM2` for a re-run, or
`manual` for a batch with no single letter.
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
