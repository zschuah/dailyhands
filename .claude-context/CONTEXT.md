# Lesson tagging and Learn mode — shared understanding

Date: 2026-12-14
Status: **Shared understanding reached. No plan or code yet.**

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
  one pillar per lesson (32 pillars, including `L1L99`, `L2L99`, `L3L99` as a
  visually distinct pillar kind). Pillar states: unlocked lessons (starter
  L1L3–L1L5 plus the earliest lesson that still has locked entries) vs locked
  lessons (later lessons). Hover raises pillars and the read-out shows the
  lesson label; clicking does nothing yet.
  - **Layout**: 12 × 3 grid, three rows by level back to front (Level 1 on the
    back row, Level 2 middle, Level 3 front), curriculum order left to right.
    Named lessons are single-cell pillars; the extra bands stretch to fill the
    row: `L1L99` = 3 cells wide, `L2L99` and `L3L99` = 2 cells wide. Level 1
    starts at the row's left edge (no blank cells for L1L1–L1L2).
  - **Rest height**: encodes completion. A **fully unlocked** lesson (starter
    L1L3–L1L5, or a finished lesson — every entry unlocked) stands at its
    word-count height on a square-root scale (height ∝ √count, so `L1L99` ≈
    12.8, `L1L6` ≈ 4.0, `L1L5` ≈ 3.3). Any lesson with locked words stays
    depressed as a low stump. Stroke brightness encodes availability: **bright**
    = unlocked lesson (fully unlocked ones, plus the current in-progress
    earliest lesson with locked entries); **dim** = future locked lessons.
    So: tall+bright = finished, depressed+bright = current, depressed+dim =
    locked. `LxL99` width stays fat in all states. Hover still lifts any pillar
    on top of its rest height.
- **Phase 3 — Belt**: clicking a pillar makes the Terrain disappear and a
  Hairline Belt appear showing that lesson's words; a Learn button below it
  (disabled for locked lessons). Clicking a locked pillar still previews its
  Belt.
  - **Placement**: the Terrain replaces the "Welcome! Welcome!" wave card in
    the homepage hero section; CardTrio stays in the section below.
  - **Belt contents**: every Bank entry of the selected lesson, verbatim names
    (including parentheticals), ordered alphabetically by name and looping
    continuously. An envelope drops onto a tray for each word; the tray stack
    is capped at 5 and the oldest slides out of view as a new one lands.
  - **Word display**: no text inside the SVG (Hairline rule 10). An HTML label
    above the tray shows the word of the envelope that just landed: it fades
    in as the envelope drops and drifts up and fades out again. Hovering slows
    the belt (as in the stock belt figure).
  - **Returning**: a "Back" / "All lessons" HTML button above the Belt (plus
    Escape) swaps the Belt back to the Terrain.
  - **Learn button**: every unlocked pillar (starter L1L3–L1L5, plus the
    earliest lesson with locked entries) has an enabled Learn button. Pressing
    it goes to `/learn` with the selected lesson as the session scope. Locked
    pillars show their Belt with the Learn button disabled.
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
  3. **Same-recording alias** of a tagged entry → inherits that entry's lesson
     (13 further entries; `Cloud` already falls under rule 2).
  4. **Everything else** → manually assigned L1/L2/L3 as `LxL99` (324 entries).
- `LxL99` sorts **after that level's 11 lessons, before the next level**
  (L1L3…L1L11 → L1L99 → L2L1… → L3L99). This means the curriculum has
  off-curriculum bands of 165 / 81 / 73 signs after Levels 1, 2 and 3.
- Future letter batches (N–Z) are handled in the same Phase 1 work: the review
  editor gains a lesson field (pre-filled from exact CSV match, else L1/L2/L3
  choice), `signs:insert` writes it, and a validation/typecheck ensures every
  entry has a lesson. Do not change the batch tooling until executing Phase 1.

#### Current totals (verified)

- 922 entries total, 0 missing a lesson. (5 signs added 2026-12-16: `Appoint`
  → L1L99; `Branch (Noun)`, `Branch (Verb)`, `Chase (Noun)`, `Chase (Verb)` →
  L3L99.)
- 576 exact CSV matches + 9 spelling/plural variants + 13 aliases + 324 manual
  = 922.
- Per lesson: L1L3 21, L1L4 19, L1L5 11, L1L6 16, L1L7 13, L1L8 17, L1L9 24,
  L1L10 22, L1L11 32, L1L99 166; L2L1 24, L2L2 18, L2L3 13, L2L4 22, L2L5 29,
  L2L6 18, L2L7 18, L2L8 18, L2L9 21, L2L10 20, L2L99 81; L3L1 21, L3L2 27,
  L3L3 26, L3L4 24, L3L5 14, L3L6 25, L3L7 22, L3L8 18, L3L9 21, L3L10 24,
  L3L99 77.
- Starter set (L1L3–L1L5): **51 entries**.
- Learnable pool for the Bank counter: **921** (922 minus `At (Preposition)`,
  a `PROBLEM_IDS` entry with placeholder images that can never be learned).
- The full generated mapping (all 922 entries with `lesson` and how it was
  derived: exact / variant / alias / manual) is in
  `.claude-context/lesson-map.json`.

#### Inherited entries (22)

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

#### Manual assignments (324)

**L1L99 (166):**
Able, About, Above, Ache, Across, Address, Afraid, Again, Ago, Ahead, All,
Already, Alright, Angry, Another, Answer, Any, Appoint, Area, Around, Ask,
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

**L2L99 (81):**
Add (Math), Alcohol, Apricot, At sign (Symbol), Bacon, Bald, Bar, Barn, Bath,
Belief, Believe, Blanket, Block, Bracket (Symbol), Bridge, Build, Cafe, Camera,
Camp, Cherry, Closet, College, Computer, Corn, Couch, Crayon, Cream, Cucumber,
Cupboard, Divide (Math), Doughnut, Drawer, Dust, Earth, Electric, Email,
Equal (Math), Exam, Facebook (Brand), Farm, Fax, Fence, Financial, French Fries,
Full Stop (Symbol), Garage, Garden, Gas, Gate, Gift (Noun), Goosebumps,
Grab (Brand), Grocer, Gum (Food), Hamburger, Hashtag (Symbol), Hyphen (Symbol),
Idea, Intelligent, Instagram (Brand), Internet, Interpret, Interpreter (Job),
Jealous, Jeans, Jelly, Job, Kill, Language, Lettuce, Lime, Magazine, Map,
Mayonnaise, Measure, Microphone, Minus sign (Math), Mirror, Multiply (Math),
Museum, Mustard

**L3L99 (77):**
Allergy (Food), Allergy (Medical), Ang Mo Kio (Place), Angel, Ant (Animal),
April Fools' Day, Bear (Animal), Beaver (Animal), Bedok (Place), Bee (Animal),
Bishan (Place), Boon Lay (Place), Braddell (Place), Branch (Noun),
Branch (Verb), Bug (Animal),
Bukit Batok (Place), Bukit Gombak (Place), Bull (Animal), Buona Vista (Place),
Bush, Butterfly (Animal), Camel (Animal), Chase (Noun), Chase (Verb),
Chick (Animal), Chinese Garden (Place),
Choa Chu Kang (Place), Clementi (Place), Cochlear Implant, Commonwealth (Place),
Covid 19, Deafblind, Deer (Animal), Defecate, Degree Celsius,
Dhoby Ghaut (Place), Drug, Duck (Animal), Duckling (Animal), Eagle (Animal),
Easter, Elephant (Animal), Eunos (Place), Feather, Foot (Unit), Fox (Animal),
Frog (Animal), Fur, Giraffe (Animal), Goose (Animal), Government, Grass,
Hard of hearing, Hare (Animal), Hearing Aid, Hen (Animal), Hill,
Hippopotamus (Animal), Horse (Animal), Hunt, Insect (Animal),
International Week of Deaf People, Joo Koon (Place), Jurong East (Place),
Kallang (Place), Khatib (Place), Kranji (Place), Lakeside (Place),
Lavender (Place), Law, Leaf, Marina South Pier (Place), Marsiling (Place),
Moon, Mountain, Mouse (Animal)

### Unlock model (Phase 4)

- Unlocking is **per Bank entry** (922 independent units). Two entries sharing
  an animation are independent; no family grouping and no session dedupe.
- **Starter set is derived**, not stored: entries labelled L1L3, L1L4 or L1L5
  (51 today). It grows automatically as new L1L3–L1L5 entries enter the bank.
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

- `/learn` is reachable only via a selected pillar's Belt: the lesson is
  passed in React Router location state (`navigate("/learn", { state: { lesson
  } })`), so the URL stays plain `/learn` with no query or path param. Refresh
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
- **Session**: 5 distinct locked entries chosen at random from the selected
  lesson only. No top-up from following lessons — if fewer than 5 remain in the
  selected lesson, the session is just those. For a lesson whose entries are
  all already unlocked (starter L1L3–L1L5, finished lessons), Learn runs a
  **re-learn**: 5 random entries from that lesson; Tick/Cross changes nothing.
  All 921 learnable entries unlocked → completion state ("You've unlocked
  every learnable sign — 921 of 921") with a button back to the Bank; no
  Tick/Cross UI.
- **Crossed signs** stay locked and remain eligible in later random draws (not
  guaranteed a slot); they never repeat within one session.
- After 5 entries: learning sessions show a summary ("X learned, Y to revisit")
  with **Learn 5 more**; re-learn sessions show a neutral summary ("Practice
  complete") with **Practise 5 more**. Pressing the 5-more button always
  checks the selected lesson first: if it still has locked entries, draw 5
  random from them; otherwise move on to the earliest lesson that still has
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
- Pillar grid arrangement and exact hover read-out format (`L1·6` etc.) are
  left to the `/hairline-create` concept step.
- Learn prompt uses verbatim display names, including parentheticals.

## Not decided / deferred

- Supabase `signs` table schema was not inspected; choose strip vs. column at
  plan time.
- No review editor for the 324 manual assignments: the agreed mapping is in
  this doc and `lesson-map.json`; Phase 1 applies it directly.
