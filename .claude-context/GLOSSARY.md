# DailyHands Sign Bank

The sign data, its coverage of the NTU SgSL index, and the letter-by-letter
process for extending it.

## Language

**Coverage**:
The contiguous alphabetical prefix of site words that have a bank entry, from
`Able` through the current **Frontier**.
_Avoid_: range, progress, count

**Frontier**:
The last site word in **Coverage** order that has a stored link. Derived from
`app/data` on every run; never stored as a constant.
_Avoid_: range end, current letter

**Batch**:
One letter-scoped extension run, from targets through data insertion, identified
by a **Batch id**.
_Avoid_: phase, run, job

**Batch id**:
The label of a **Batch**: `letterM`, `letterN`, `letterM2` for a re-run, or
`manual` for a letter-less insertion.
_Avoid_: folder name, session

**Letter batch**:
A **Batch** whose targets are exactly the uncovered site words of the **Frontier**
letter. Its entries all share that letter's first site word.
_Avoid_: alphabet, letter file

**Target**:
One site word in a **Batch**, together with its **Variants**.
_Avoid_: missing sign, gap

**Variant**:
One recording of a site word. A word may have several; the chosen **Variant**
supplies the GIF and Step 1 still.
_Avoid_: option, version

**Site-word alias**:
An index word deliberately covered without a link of its own
(`Feet (body part)`, `Foot (Unit of measurement)`). Not a gap.
_Avoid_: duplicate, missing

**Entry alias**:
A bank entry that reuses another entry's images by storing the target's link
(e.g. `Belief` → `Believe`). Not a **Site-word alias**.
_Avoid_: shared image, duplicate

**Preview**:
The current **Batch**'s downloaded **Variant** GIFs and Step 1 stills, held in
`sign-images/batches-preview/`.
_Avoid_: assets, images

**Upload set**:
The current **Batch**'s files ready for ImageKit, held in
`sign-images/batches-upload/`.
_Avoid_: optimised, output

**Record**:
The durable, small per-**Batch** files (`targets`, `manifest`, `insertions`,
editor and quality pages, logs) under `sign-images/batches/<batchId>/`.
_Avoid_: archive, history

**Scratch**:
The single-batch **Preview** and **Upload set** folders. Emptied when a
different **Batch** starts.
_Avoid_: cache, temp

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
