# Roughjs homepage — shared understanding

Dates: 2026-12-23 (steps 1–4)
Status: **Archived — superseded as current context by [../CONTEXT.md](../CONTEXT.md) (Learn mode). Steps 1–3 built; Step 4 shared understanding reached; no code yet.**

Supersedes [2026-12-14-lesson-tagging-terrain.md](2026-12-14-lesson-tagging-terrain.md):
the Hairline Terrain, Belt and HomeChooser direction is scrapped (reverted in
`09faf1d`). Learn is redesigned in [../CONTEXT.md](../CONTEXT.md).
Phase 1 lesson labels remain in
`app/data/letter*.ts` unchanged. The whole plan of phases 1–4 is reopened,
starting with the homepage and a roughjs visual language.

## Step 1 — roughjs waving hand

### Scope

- Touches **only** the welcome-card image in `app/routes/home.tsx`: the
  roughjs waving-hand canvas replaces `wave.webp` (`<img className="w-60 h-60">`).
- Rest of the homepage (welcome text, card layout, scroll hint, CardTrio), the
  Bank, Hard Mode, data and tooling stay exactly as today. No chooser, no
  Terrain/Belt.
- No `VERSION_NUMBER` bump and no README changelog yet — the user wants to see
  the hand first.
- Later homepage steps are designed after the hand is reviewed.

### The drawing

- A roughjs redraw of the exact 👋 figure in `app/assets/wave.webp`: same
  silhouette, yellow fill, orange-brown outline (including the inner thumb
  crease), darker gold shading patches, two grey-blue motion arcs per side
  (top-right and bottom-left). Transparent background, sits on the zinc-200
  card.
- Style: **rough but tidy** — a childlike crayon feel that is clearly the same
  emoji. Outline ~4–5 px with moderate wobble (`roughness` ≈ 1.5, slightly
  open double pass); yellow fill as diagonal hachure strokes with a tight gap
  so crayon texture and thin white gaps show; gold shading scribbled over
  palm/thumb; motion arcs as thicker chalky grey-blue strokes. Palette sampled
  from the asset.
- Fixed seed so every visit produces the identical still.

### Rendering and behaviour

- **Canvas 2D**, not SVG: one `<canvas className="w-60 h-60">` sized to the box
  × `devicePixelRatio`, drawn in a `useEffect` with `requestAnimationFrame`;
  stop the loop when finished and cancel on unmount. Replaces the `<img>`'s
  `alt="👋"` with an accessible equivalent (`role="img"`, `aria-label="👋"`).
- **Plays once per page load** on mount (after the card's `fadeIn` finishes).
  Scrolling away and back does not replay; no replay control, no localStorage
  flag. Navigating away mid-draw cancels; returning remounts and draws again.
- **Timing** (revised — all three sketches run 2000 ms total, see Step 4):
  wait 0.5 s for the card's `fadeIn` (first load only, outside the 2000 ms),
  then 900 ms tracing the outline + thumb crease as one continuous pen stroke
  → 650 ms yellow crayon fill as a single diagonal sweep along the hand's tilt
  (bottom-left → top-right) → 200 ms gold shading patches → 250 ms for the
  four motion arcs → stop on the still. No artificial pauses.
- **No visible pen/crayon tip** or cursor — strokes grow from their start
  point and the fill sweeps in.
- **Reduced motion: out of scope** — the draw-in always runs.

## Step 2 — Learn / Practice buttons under the hand

### Placement and layout

- Inside the existing welcome card, with the `Welcome! Welcome!` text below
  the hand (column: hand → text → buttons). Card padding (`p-8`) and everything
  else on the page unchanged.
- The two buttons sit **side by side** in a `grid grid-cols-2 gap-3 w-full`
  row, both `w-full` so they are the same width; the row is the same width as
  the hand (240 px).
- A small top margin (e.g. `mt-4`) separates the text from the button row.

### Look

- Same picks as the scrapped `HomeChooser` (Practice icon later changed from
  `PiHandWaving` to `PiBarbell`): Learn = `btn btn-primary` +
  `PiGraduationCap`; Practice = `btn btn-secondary` + `PiBarbell`
  (`react-icons/pi`).
- No descriptions — each button is a single horizontal row: icon (`size-6`/
  `size-7`) + label (`text-lg font-semibold`), centred. Order: Learn on the
  left, Practice on the right.

### Behaviour

- **Practice**: on click, `window.scrollTo({ top: document.body.scrollHeight,
  behavior: "smooth" })` — the old handler verbatim, gliding to CardTrio at the
  bottom.
- **Learn**: no `onClick`, rendered as a normal active-looking button (not
  `disabled`); clicking it does nothing for now — wired up in a later step.

### Not changed

- Scroll-down hint, CardTrio, Bank, Hard Mode, data. No `VERSION_NUMBER` bump
  or README changelog yet. Changes stay unstaged; visual checks are the user's.

## Step 3 — hover swaps the hand for a roughjs icon sketch

### Trigger (mouse hover only)

- Hovering **Learn** swaps the canvas to a roughjs sketch of the graduation
  cap (per `PiGraduationCap`); hovering **Practice** swaps to the barbell (per
  `PiBarbell`).
- Mouse hover only — keyboard focus does nothing; touch gets no special
  handling (use `onPointerEnter`/`onPointerLeave` filtered to
  `pointerType === "mouse"` so synthesised tap-hovers don't fire).
- Hover swaps start **immediately** — no 0.5 s load delay. Hovering a button at
  any time (even mid-draw of the hand or the other icon) blanks the canvas and
  starts that icon from blank.
- On pointer leave, the **hand replays its full draw-in from blank
  immediately** (not a still). Hovering the other button directly just starts
  that icon from blank.
- After an icon finishes it holds as its still until the pointer leaves.

### Style and drawing

- Shapes hand-authored as roughjs parts in the 240 × 240 canvas, centred:
  cap traced after the Noto-style 3D emoji `app/assets/graduation-cap.webp`
  (charcoal diamond board, lighter bevel edges, dark top rim band, grey base
  body, grey button, gold tassel cord across the board, knot and fringe);
  barbell = bar + four plates mimicking the Phosphor icon.
- Emoji-style palettes (not the button colours), outlines darker same hue:
  - **Learn cap**: charcoal board (`#3F3F3F`), near-black base/rim
    (`#343434`/`#242424`), grey bevel (`#8C8C8C`) and button (`#7A7A7A`),
    golden tassel (`#F4B71B`, outline `#B07410`).
  - **Practice barbell**: steel blue-grey plates (`#8E9AAD`), dark slate
    bar/collars (`#4A5568`), charcoal outline.
- Same rhythm as the hand, two beats, 2000 ms total (see Step 4): 1000 ms
  tracing the icon's ink/outline strokes in the darker colour → 1000 ms one
  diagonal crayon hachure sweep (same ease, sweep angle, fixed seeds) colouring
  the main fill and the accent → still. No motion arcs or separate shading
  pass.
- No start delay for hover swaps.

### Accessibility and scope

- Canvas `aria-label` follows the active figure: `wave`, `Graduation cap`,
  `Barbell`.
- Buttons keep their daisyUI look and handlers (Learn inert, Practice scrolls
  down); nothing else on the homepage or app changes.
- No reduced-motion handling, no version bump / README entry; changes stay
  unstaged and visual checks are the user's.

## Step 4 — uniform 2000 ms sketch duration

- All three sketches (hand, cap, barbell) take **2000 ms** from blank to still.
- Rounded beat split: hand 900 (outline + crease) / 650 (yellow fill) / 200
  (shading) / 250 (motion arcs); cap and barbell 1000 (ink trace) / 1000
  (hachure fill).
- The hand's 500 ms first-load start delay (card `fadeIn`) stays **outside**
  the 2000 ms — that one draw ends at 2.5 s; every hover-triggered draw ends at
  exactly 2.0 s.
