# Lesson tagging and Learn mode — shared understanding

Date: 2026-12-14
Status: **Archived — superseded for the homepage** by [../CONTEXT.md](../CONTEXT.md): the Hairline Terrain, Belt and HomeChooser were reverted and scrapped; Learn is parked. Phase 1 lesson labels still stand.


## Goal

Stop showing every sign as freely available. Tag every Bank entry with its
class lesson (`LxLx`), give every user a starter set of unlocked signs, and add
a **Learn** mode that unlocks more signs in curriculum order. Locked signs stay
visible in the Bank but do not play; Home and Hard Mode only quiz unlocked
signs.

Delivered in four phases:

- **Phase 1 — tagging only**: add lesson labels to all 922 entries (data, type,
  batch tooling, validation). No user-facing change.
- **Phase 2 — homepage Terrain**: a Hairline isometric Terrain on the homepage,
  one pillar per **Unit** (36 numbered Units filling the entire 6 × 6 board;
  `lesson` stays internal teacher metadata on `SignProps`). Unit states:
  completed/finished (starter Units 1–2 plus any Unit whose learnable entries
  are all unlocked), current (earliest unfinished Unit), locked (later Units).
  Hover raises a field of pillars around the pointer; a bottom footer shows
  unlocked-Unit progress and a `Learn Unit N` button for the selected Unit.
  - **Units**: `Unit 1`–`Unit 36`, display string exactly `Unit N`. Every Bank
    entry belongs to exactly one Unit. Derived at runtime from `lesson` (no
    data migration): each level has 12 Units; named lessons get one Unit each
    in order and the level's `LxL99` lesson takes the remaining Units —
    L1L3–L1L11 = Units 1–9, L1L99 = Units 10–12; L2L1–L2L10 = 13–22, L2L99 =
    23–24; L3L1–L3L10 = 25–34, L3L99 = 35–36. `LxL99` splitting uses frozen
    first-letter range boundaries defined as constants in
    `app/utils/unitState.ts`: L1L99 A–B → Unit 10, C–F → Unit 11, G–Z → Unit
    12; L2L99 A–E → Unit 23, F–Z → Unit 24; L3L99 A–D → Unit 35, E–Z → Unit
    36. Assignment is by first display-name letter (case-insensitive;
    non-letter starts fall into the first range); entries within a split Unit
    are kept alphabetically sorted. New words slot in purely by first letter
    with no rebalancing. Current counts: Units 10–12 = 52/57/56, Units 23–24
    = 38/42, Units 35–36 = 37/34. Derived in `app/utils/unitState.ts`
    (`getUnitStates(learnedIds?)`), the sole state module.
  - **Layout**: square 6 × 6 grid, 36 single-cell Unit pillars in three level
    bands of two rows each, back to front (Level 1 back, Level 2 middle,
    Level 3 front), row-major Unit order; `row = floor((unit − 1) / 6)`,
    `col = (unit − 1) % 6`, `level = floor((unit − 1) / 12) + 1`. No filler
    stumps or empty cells; every cell is a Unit.
  - **Rest height**: fixed per state; word count never affects height. A
    **completed Unit** (every learnable entry in that Unit unlocked; starter
    Units 1–2 today) stands at fixed tall **14** world units. The **current
    Unit** (earliest unfinished Unit; Unit 3 = L1L5 today) stands at fixed
    medium **7**. **Locked** Units stay as low stumps **1.1**. Plinth and
    locked Units use the default silhouette stroke (`sil`); completed and
    current Units use bright `.hi`. No custom colours or per-pillar palette
    overrides; no `.lo` pillars.
  - **Selection mark**: a stock-Hairline 3 × 3 dot mark (centre `.dot`, eight
    outer `.dot m`, spaced ±2.5 world units) **previews on hover** — while the
    pointer targets a Unit pillar it rides that pillar's lid at its live spring
    height, painted immediately after that pillar so nearer pillars occlude
    it. On leave or over the plinth margin/off-grid the mark returns to the
    **selected** Unit pillar. Selection changes only on clicking a Unit
    pillar (completed, current or locked): it becomes the selected Unit and
    the bottom button label. Default selected is the current Unit (Unit 3
    today); hovering does not change the button or selection. Clicking the
    selected pillar or the plinth/margin does nothing. Hidden if nothing is
    targeted and there is no current Unit.
  - **Hover field**: continuous field centred on the ground point under the
    pointer anywhere over the stage/plinth (including margin). Every pillar
    rises on a spring by `8 × falloff(distance to cell centre / (radius cells
    × cell size))` added on top of its rest height. Falloff is the stock
    Hairline Terrain shape: 1 at the pointer → 0.3125 at 42% of the radius →
    0.094 floor beyond it. Fixed on the homepage at radius **3 cells**, peak
    lift **8 world units** (no slider); leaving returns all pillars to rest
    heights. The camera fit covers the maximum pose, `14 + 8 = 22` world
    units.
  - **Corner read-out and bottom button**: the app Terrain has no top-right
    read-out text. Inside the white card, below the 5:4 stage, a footer strip
    (top border) holds a centred column: a progress sentence `You have
    unlocked N units!` (N = count of available Units, i.e. finished or
    current; currently 3), then a
    daisyUI `btn btn-primary` with action text `Learn Unit N` for the selected
    Unit (default `Learn Unit 3`, updates on click; no click action yet), then
    a reserved-height helper line (`min-h-5`, small grey text). If the
    selected Unit is locked (`!available`), the button is `disabled` and the
    helper reads exactly `This unit is locked`; for a completed/current Unit
    the button is enabled and the helper is blank (height reserved so the card
    does not jump). All 36 Units remain selectable, including locked ones. The
    figure still writes hovered Unit label / `rest` to `read.textContent`
    internally for the standalone Hairline bench.
- **Phase 3 — Belt**: clicking `Learn Unit N` in the Terrain footer opens the
  **Belt** for the selected available Unit (pillars still only select; locked
  Units have a disabled footer button and cannot open a Belt).
  - **Placement**: inside the same white Terrain card (`w-[min(88vw,520px)]`),
    same 8/5 stage frame (`viewBox="0 35 400 250"`, inline `aspectRatio: 8 / 5`);
    the Terrain footer is hidden while the Belt shows. Header above stage:
    centred `Unit N` heading. Below stage: a centred row with `Back` button on
    the left in `btn btn-secondary` and `Start` button on the right in
    `btn btn-primary` (Start enabled placeholder; Phase 4 wires it to `/learn`
    with this Unit as session scope). `Back` or Escape returns to Terrain with
    the selected Unit preserved (Terrain remount restores it).
  - **Belt contents & motion** (modeled on Hairline’s `resend-belt`): a rounded
    block sits on the left with a raised waving-hand relief with two motion
    arcs each side (hand face bright at rest, newest riding envelope bright
    while hovered); a slot at its front feeds a belt with moving slats toward an open
    tray (near walls/lip drawn over the contents) on the right. Opening the
    Belt draws the Learn-session subset via `pickSessionEntries`: up to 5
    distinct learnable entries (`SIGN_LIST`, excludes `PROBLEM_IDS`) — locked
    entries of an in-progress Unit, or all learnable entries for re-learn on a
    completed Unit, fewer if fewer eligible — sorted alphabetically by
    verbatim display name (parentheticals included) and stored so Phase 4’s
    `Start` reuses the same subset/order; `Back` → reopen draws a new subset.
    Those envelopes are sent one pass in that order as blank envelopes with
    flap seam. **Auto-start**:
    opening the Belt starts the belt immediately without pointer input;
    envelopes emerge from under the block, ride to the end and hop over the
    tray rim into a jittered/settling pile (newest on top, max 5; on the 6th
    arrival the oldest is removed). After the last envelope lands the figure
    settles and stops; no auto-replay; reopening starts from the first word.
    Pointer hover only switches the bright highlight between the block stamp
    and the newest riding envelope; it does not pause or run the belt. No
    word-count read-out; plays normally under reduced motion. Speed slider
    range 30/45/60 (default 45).
  - **Word display**: no text inside the SVG (Hairline rule 10). A
    pointer-events-none HTML overlay inside the Belt stage above the tray
    shows the just-landed word verbatim; it fades in on landing, holds, drifts
    up and fades out; long words wrap within a max width.
  - **Figure**: `app/hairline/belt.js` (Hairline ES module beside `terrain.js`,
    typed by `belt.d.ts`), validated standalone via `/hairline-create`; app
    crop window `y 35–285` respected so nothing clips. Terrain figure accepts
    an initial `selected` label on remount.
- **Phase 4 — locking and Learn**: starter set, learned storage, Learn route,
  Bank lock treatment, filtered game pools, reset control.

## Domain terms

Recorded in [GLOSSARY.md](GLOSSARY.md): **Bank entry**, **Lesson label**,
**Class glossary**, **Extra word**, **Starter set**, **Learned sign**,
**Unlocked** / **Locked**, **Learn session**. Note that **Lesson label** is
deliberately not called a "tag" — **Tag** already means the sense-label
metadata (`place`, `animal`, …).

## Settled decisions

### Lesson labels (Phase 1)

- Every Bank entry gets a `lesson` string (`L1L3`, `L2L7`, `L1L99`, …). No
  priority number; within a lesson, order is alphabetical by name.
- Source is `sign-images/glossary.csv` (987 words, 29 lessons, L1L3–L3L10,
  sorted by priority/teaching order).
- Matching is by normalised display name (parentheticals stripped), with these
  rules:
  1. **Exact normalised match** → that CSV word's lesson (earliest row wins).
     Where a word appears in several lessons, the earliest lesson is used
     (e.g. `Mother` → L1L10 not L2L1; `Light` → L1L6 not L2L4; `Animal` →
     L2L10 not L3L3).
  2. **Spelling/plural variant** of a CSV word → inherits that lesson (9
     entries).
  3. **Similar word** (same lemma or same named concept as a CSV word:
     inflection, reordered compound, clipping, rename; not merely the same
     root) → inherits that glossary word's lesson (8 entries; see below).
     Same-root/different-sense words (`Hear`/`Hearing`, `Lovely`/`Love`,
     `Bath`/`Bathroom`, `Camera`/`Digital Camera`, `Chick`/`Chicken`,
     `Bedok`/`Bedok Reservoir`, `Kallang`/`Kallang River`, `Deafblind`/`Blind`,
     `Hard of hearing`/`Hearing Aid`/`Hearing`, `Foot (Unit)`/`Foot`) stay
     `LxL99`.
  4. **Same-recording alias** of a tagged entry → inherits that entry's lesson
     (13 further entries; `Cloud` already falls under rule 2).
  5. **Everything else** → manually assigned L1/L2/L3 as `LxL99` (316 entries).
- `LxL99` sorts **after that level's 11 lessons, before the next level**
  (L1L3…L1L11 → L1L99 → L2L1… → L3L99). This means the curriculum has
  off-curriculum bands of 165 / 80 / 71 signs after Levels 1, 2 and 3.
- Future letter batches (N–Z) are handled in the same Phase 1 work: the review
  editor shows an assistant-curated suggested lesson and reason per card
  (pre-filled as the Lesson value, with a helper line), `signs:insert` writes
  it, and a validation/typecheck ensures every entry has a lesson. Do not
  change the batch tooling until executing Phase 1.

#### Current totals (verified)

- 922 entries total, 0 missing a lesson. (5 signs added 2026-12-16: `Appoint`
  → L1L10; `Branch (Noun)`, `Branch (Verb)`, `Chase (Noun)`, `Chase (Verb)` →
  L3L99.)
- 576 exact CSV matches + 9 spelling/plural variants + 13 aliases + 8 similar
  words + 316 manual = 922.
- Per lesson: L1L3 21, L1L4 19, L1L5 11, L1L6 16, L1L7 13, L1L8 17, L1L9 24,
  L1L10 23, L1L11 32, L1L99 165; L2L1 24, L2L2 18, L2L3 13, L2L4 22, L2L5 29,
  L2L6 19, L2L7 18, L2L8 18, L2L9 21, L2L10 20, L2L99 80; L3L1 23, L3L2 27,
  L3L3 27, L3L4 24, L3L5 14, L3L6 26, L3L7 24, L3L8 18, L3L9 21, L3L10 24,
  L3L99 71.
- Starter set (L1L3–L1L4, Units 1–2): **40 entries**.
- Learnable pool for the Bank counter: **921** (922 minus `At (Preposition)`,
  a `PROBLEM_IDS` entry with placeholder images that can never be learned).
- The full generated mapping (all 922 entries with `lesson` and how it was
  derived: exact / variant / alias / manual) is in
  `.claude-context/lesson-map.json`.

#### Inherited entries (30)

Spelling/plural variants (9):

| Entry | Lesson |
|---|---|
| Chickenpox | L3L1 |
| Cloud | L3L9 |
| Curtain | L2L4 |
| Drowsy | L3L2 |
| Fireworks | L3L7 |
| Glow stick | L3L8 |
| Hailstone | L3L9 |
| Instalment | L1L8 |
| Lungs | L3L1 |

Same-recording aliases (13, plus `Cloud` already above):

| Entry | Alias of | Lesson |
|---|---|---|
| Bicycle | Cycle (Verb) | L1L10 |
| Condo | Condominium | L2L4 |
| Cough Mixture | Cough Syrup | L3L2 |
| Endurance | Endure | L3L6 |
| Explosion | Explode | L3L7 |
| Film | Cinema / Movie | L2L7 |
| Freezing (Adj) | Freeze / Frozen (Adj) | L3L9 |
| Immediate (Adj) | Immediately (Adv) | L1L4 |
| Investment | Invest | L2L5 |
| Lantern Festival | Mid-Autumn Festival | L3L5 |
| Laughter | Laugh | L3L8 |
| Long time ago | Ancient / Long ago | L3L6 |
| Meaning (Noun) | Mean (Verb) | L1L7 |

Similar words (8):

| Entry | Glossary word | Lesson |
|---|---|---|
| Appoint | Appointment | L1L10 |
| Allergy (Food) | Food allergy | L3L1 |
| Allergy (Medical) | Medicine allergy | L3L1 |
| April Fools' Day | April Fools' | L3L7 |
| Easter | Easter Day | L3L7 |
| Hamburger | Burger | L2L6 |
| Hippopotamus (Animal) | Hippo | L3L3 |
| International Week of Deaf People | International Week of the Deaf | L3L6 |

#### Manual assignments (316)

**L1L99 (165):**
Able, About, Above, Ache, Across, Address, Afraid, Again, Ago, Ahead, All,
Already, Alright, Angry, Another, Answer, Any, Area, Around, Ask,
At (Preposition), Awake, Away, Back, Bad, Bake, Ball, Balloon, Banana,
Beautiful, Because, Become, Begin, Behind, Belong, Below, Beside, Best, Better,
Billion (Numeral), Bite, Boat, Body, Both, Bother, Bowl, Box (Noun), Bring,
Brush, Bubble, But, Butter, Can, Candy, Cannot, Chew, Climb, Cold, Comb (Noun),
Comb (Verb), Cool, Correct, Crawl, Crazy, Cry, Cup, Day, Dear (Adj), Different,
Dig, Dine, Dirty, Discuss, Do, Do Not, Doll, Dry, During, Ear, Easy,
Eight (Numeral), Eighteen (Numeral), Eleven (Numeral), Empty, End, Enough,
Ever, Excited, Face (Noun), Fail, Far, Feel, Feet, Few, Fifteen (Numeral),
Fill, Five (Numeral), Fix, Float, Fly, Food, Foot, For, Four (Numeral),
Fourteen (Numeral), Friend, From, Front, Future, Glass, Grey, Grow, Guess,
Hair, Hand, Happy, Hate, Have, He, Hear, Here, Hide, High, Hole, Hop,
Hundred (Numeral), Hurt, Ice cream, If, In, Jump, Just, Kind, Kiss, Large,
Lazy, Least, Leg, Less, Letter, Lie, Listen, Little, Live, Lot, Loud, Lovely,
Low, Mad, Mail, Many, Market, Mask, Maybe, Million (Numeral), Mix, Moment,
More, Most, Motorbike, Motorcycle, Move, Much, Must, My

**L2L99 (80):**
Add (Math), Alcohol, Apricot, At sign (Symbol), Bacon, Bald, Bar, Barn, Bath,
Belief, Believe, Blanket, Block, Bracket (Symbol), Bridge, Build, Cafe, Camera,
Camp, Cherry, Closet, College, Computer, Corn, Couch, Crayon, Cream, Cucumber,
Cupboard, Divide (Math), Doughnut, Drawer, Dust, Earth, Electric, Email,
Equal (Math), Exam, Facebook (Brand), Farm, Fax, Fence, Financial, French Fries,
Full Stop (Symbol), Garage, Garden, Gas, Gate, Gift (Noun), Goosebumps,
Grab (Brand), Grocer, Gum (Food), Hashtag (Symbol), Hyphen (Symbol),
Idea, Intelligent, Instagram (Brand), Internet, Interpret, Interpreter (Job),
Jealous, Jeans, Jelly, Job, Kill, Language, Lettuce, Lime, Magazine, Map,
Mayonnaise, Measure, Microphone, Minus sign (Math), Mirror, Multiply (Math),
Museum, Mustard

**L3L99 (71):**
Ang Mo Kio (Place), Angel, Ant (Animal),
Bear (Animal), Beaver (Animal), Bedok (Place), Bee (Animal),
Bishan (Place), Boon Lay (Place), Braddell (Place), Branch (Noun),
Branch (Verb), Bug (Animal),
Bukit Batok (Place), Bukit Gombak (Place), Bull (Animal), Buona Vista (Place),
Bush, Butterfly (Animal), Camel (Animal), Chase (Noun), Chase (Verb),
Chick (Animal), Chinese Garden (Place),
Choa Chu Kang (Place), Clementi (Place), Cochlear Implant, Commonwealth (Place),
Covid 19, Deafblind, Deer (Animal), Defecate, Degree Celsius,
Dhoby Ghaut (Place), Drug, Duck (Animal), Duckling (Animal), Eagle (Animal),
Elephant (Animal), Eunos (Place), Feather, Foot (Unit), Fox (Animal),
Frog (Animal), Fur, Giraffe (Animal), Goose (Animal), Government, Grass,
Hard of hearing, Hare (Animal), Hearing Aid, Hen (Animal), Hill,
Horse (Animal), Hunt, Insect (Animal),
Joo Koon (Place), Jurong East (Place),
Kallang (Place), Khatib (Place), Kranji (Place), Lakeside (Place),
Lavender (Place), Law, Leaf, Marina South Pier (Place), Marsiling (Place),
Moon, Mountain, Mouse (Animal)

### Unlock model (Phase 4)

- Unlocking is **per Bank entry** (922 independent units). Two entries sharing
  an animation are independent; no family grouping and no session dedupe.
- **Starter set is derived**, not stored: entries labelled L1L3 or L1L4
  (40 today; Units 1–2). It grows automatically as new L1L3–L1L4 entries enter
  the bank.
- **Learned set** stores only entry IDs ticked in Learn in `localStorage`
  (suggested key `learnedSigns`), shared through context so Bank, Learn, Home
  and Hard Mode update together in a session.
- **Unlocked = starter set ∪ learned set.** Locked = everything else.
  `At (Preposition)` (PROBLEM_IDS) can never be unlocked or learned.
- `EXCLUDED_IDS` (hard-mode homograph exclusions) are still learnable and
  unlockable; Learn draws from `SIGN_LIST` (excludes `PROBLEM_IDS` only).

### Home and Hard Mode

- **CardTrio** draws only from unlocked entries (`SIGN_LIST` filtered by
  unlocked set).
- **Hard Mode** draws only from unlocked entries (`HARD_MODE_LIST` filtered by
  unlocked set), so homograph exclusions still apply.
- Preloading/next-round generation uses the same filtered pools.
- Because the starter set is derived from data, it is available on the SSR
  render; learned entries arrive ~10 ms later via `useSSRLocalStorage`, so the
  pools are never empty.

### Learn mode

- `/learn` is reachable only via a selected Unit's Belt (`Start`): the Unit
  and its pre-drawn ≤5-word session subset are passed in React Router location
  state, so the URL stays plain `/learn` with no query or path param. Refresh
  or hand-typed `/learn` has no state and redirects home (ticks already saved
  are unaffected). NavbarMenu gains no Learn item (Home already lands on the
  Terrain).
- **Card flow**: show the word large (verbatim Bank entry name, including
  parentheticals such as `Light (Colour)`), with text asking whether the user
  knows the sign. Click the word to reveal the animated sign (reuse `Card`,
  `variant="spinner"`, `isSelected`, `isReveal={false}` so its own name overlay
  stays hidden). After reveal, show "Did you get it right?" with **Tick** and
  **Cross** (hidden/disabled until revealed). The word remains visible.
- **Tick** unlocks the entry immediately; **Cross** leaves it locked. No undo;
  the word is revealed briefly before advancing. After Tick or Cross the next
  word advances automatically after ~1 second with the resolved word/sign
  still visible (no extra Next click). `learnedSigns` is written to
  `localStorage` on every Tick (via context + `useSSRLocalStorage`), not
  batched at session end. Because the hook loads `localStorage` ~10 ms after
  mount, `/learn` waits for the learned set to be ready before drawing the
  queue.
- **Session**: the ≤5-word subset drawn when the selected Unit’s Belt opened
  (see Phase 3): 5 random locked learnable entries of that Unit, or all of
  them if 1–4 remain; no top-up from another Unit. For a completed Unit,
  **re-learn**: 5 random learnable entries from it (fewer if fewer exist);
  Tick/Cross changes nothing. `Start` launches `/learn` with that same subset
  in its alphabetical order. All 921 learnable entries unlocked → completion
  state ("You've unlocked every learnable sign — 921 of 921") with a button
  back to the Bank; no Tick/Cross UI.
- **Crossed signs** stay locked and remain eligible in later random draws (not
  guaranteed a slot); they never repeat within one session.
- After 5 entries: learning sessions show a summary ("X learned, Y to revisit")
  with **Learn 5 more**; re-learn sessions show a neutral summary ("Practice
  complete") with **Practise 5 more**. Pressing the 5-more button always
  checks the selected Unit first: if it still has locked entries, draw up to 5
  random from them; otherwise move on to the earliest Unit that still has
  locked entries (the current learning frontier).
- **No score change** in Learn.

### Bank

- Unlocked tiles look as today.
- Locked tiles stay in the grid with their name visible, muted/grayscale with a
  small lock icon; no animation is loaded.
- Clicking a locked tile opens the same floating panel position as the animated
  preview, showing "This sign is locked. Learn more here." where **here** is an
  `<a>` to the entry's NTU `link`, opening in a new tab. Clicking away closes
  it.
- Search and the letter scrubber still include locked signs.
- Add an unlocked counter near the Bank header in addition to the existing
  coverage progress: **X of 921 unlocked** (learnable pool; excludes the
  problem ID so it can reach completion).

### Reset

- Add a separate **Reset learned signs** menu item in the drawer with its own
  confirmation. It clears only the learned set; score is untouched and the
  derived starter set remains.
- Existing **Reset score** is unchanged.

## Technical notes for the plan

- `lesson` becomes a required top-level field on `SignProps`, typed plain
  `string` (not a literal union), holding the `LxLx` label such as `"L1L3"`.
  It is not inside `tags`, which stays sense-label metadata only. Every entry
  in `app/data/letter*.ts` gets it. Bump `VERSION_NUMBER` and the README
  changelog with each user-facing phase release (Phases 2, 3 and 4), per
  convention.
- **Supabase sync**: the dev-only Bank "Update Signs" action posts the whole
  `RAW_LIST` to the `signs` table. A new `lesson` property would fail unless
  the table has that column; no app code reads signs back from Supabase. Default
  is to strip `lesson` in the action payload (or add a column if the user
  wants it in Supabase) and verify before running Update Signs.
- No version bump or README entry during Phase 1 (invisible).
- **Hairline integration**: the npm package `@lucasmarkes/hairline` ships 33
  fixed figures and does not expose its engine or a custom-figure/click API,
  so it is not used (installed and uninstalled during design). Instead, vendor
  the Hairline skill's `kernel.js` and bench CSS unchanged into
  `app/hairline/`, place the custom Terrain/Belt figure JS beside it, and
  wrap it in a thin React component (`HL.inject`, mount in a layout effect,
  `destroy` on cleanup). Build and validate each figure with `/hairline-create`
  as a standalone HTML page first. The kernel's `pointer(stage, { move, down,
  leave })` gives click handling; hit-test the ground plane with `unproj`.
- Terrain layout is the 6 × 6 level-band grid above (revised from the earlier
  12 × 3 wide-band design after review); the app footer shows unlocked-Unit
  progress and a `Learn Unit N` button (default `Learn Unit 3`), and the
  figure's internal bench read-out shows the hovered Unit label or `rest`.
- Learn prompt uses verbatim display names, including parentheticals.

## Not decided / deferred

- Supabase `signs` table schema was not inspected; choose strip vs. column at
  plan time.
- No review editor for the 316 manual assignments: the agreed mapping is in
  this doc and `lesson-map.json`; Phase 1 applies it directly.
