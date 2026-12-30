# Home sketch previews on touch — unified "armed" model

Date: 2026-12-30
Status: **Agreed, not implemented.**

Problem: Home's RoughJS sketches ([HomeSketch.tsx](app/components/home/HomeSketch.tsx))
only draw on mouse hover ([HomeButtons.tsx](app/components/home/HomeButtons.tsx)
ignores non-mouse pointers), so touch users only ever see the default "hand"
sketch. Goal: let touch users preview each button's sketch with tap-once-to-see,
tap-again-to-enter, with an unmistakable "first tap registered" indicator — and
do it without desktop regressions or SSR/media-query machinery.

## Decisions

- **Model U2 (unified arming).** One state in [home.tsx](app/routes/home.tsx):
  `armed: ButtonId | null`. There is no separate "hovered" vs "armed" pair.
  Mouse hover arms a button (via existing `pointerType === "mouse"` checks on
  `onPointerEnter`/`onPointerLeave`); touch first tap arms it. **Armed means the
  next activation enters.** Armed drives the sketch figure, the button fill,
  and the welcome text.
- **Uniform click rule.** `handleClick(id, activate)`: `if (event.detail === 0)
  { onDisarm(); activate(); return; }` (one-line comment: keyboard/screen-reader
  click, not a pointer), then `if (armed !== id) { event.preventDefault();
  onArm(id); return; }`, else `onDisarm(); activate();`. No `pointerType` check
  in the click handler. Consequences: desktop mouse hover arms → first click
  enters (unchanged one-click navigation); touch: first tap arms, second tap
  enters; hybrid devices work per input (finger taps arm because touch
  `pointerenter` is ignored; mouse hovers arm via its own events).
- **Keyboard / screen reader**: `detail === 0` guard activates directly (one
  Enter navigates, no preview) — today's behavior. No `:focus-visible` arming
  (rejected: extra handlers/ordering traps).
- **All three buttons share the rule.** Learn and Bank are `<Link>`s; Practice
  is a scroll button: first tap arms (barbell sketch), second tap disarms and
  smooth-scrolls to the game section, same reset-to-hand desktop already has.
- **No timeout, no click-away.** Armed persists until activation, tapping a
  different button (switches preview and arms that one), mouse `pointerleave`
  (desktop, existing behavior), or Practice's scroll/unmount. Tapping elsewhere
  (canvas, text, background) leaves it armed. Effectively a touch-only rule:
  on desktop the mouse leaving the button always disarms.
- **Armed visual = daisyUI `btn-dash` removed.** Unarmed buttons have
  `btn-dash` (`btn btn-primary btn-dash` etc.): transparent bg, dashed colored
  border, colored label. Armed removes `btn-dash` → normal solid filled button.
  No ring/pulse indicator. daisyUI's own `:hover`/`:focus-visible` rules already
  drop the dashed style on mouse hover, matching arming; its
  `@media (hover: none)` clause keeps touch buttons dashed on sticky hover until
  our state removes `btn-dash`. The three buttons therefore look dashed at rest
  on Home (accepted visual change).
- **Welcome text line** (under the sketch): idle is plain `"Welcome! Welcome!"`
  on every device — no hint copy, no CSS media query. Armed shows a short
  description of where the button goes, single line, **no second "tap again"
  prompt** (the dashed→solid flip plus description carry the cue):
  - Learn: `Unlock more SgSL signs`
  - Bank: `View all SgSL signs`
  - Practice: `Practice unlocked signs`
  Reserve a fixed/min text-slot height so the card doesn't jump between
  `"Welcome! Welcome!"` and descriptions wrapping on narrow screens.
- **No JS or CSS media-query device detection.** No `(hover: none)` CSS variant,
  no `matchMedia` hook (the library's `useMediaQuery` throws during SSR and
  hydration in this `ssr: true` app; a custom `useSyncExternalStore` hook was
  rejected as unnecessary under U2). `pointerType` is used only in the existing
  mouse hover handlers.
- **Versioning**: bump `VERSION_NUMBER` to `v0.9.4`. No README changelog line
  (user's call, deviating from the usual convention).

## Notes

- Copy caveats accepted as written: "Unlock more SgSL signs" is shown even to a
  user who has completed every Unit; "Practice unlocked signs" echoes the
  button label.
- Screen-reader: consider `aria-live="polite"` on the text line when
  implementing (not separately decided).
- Files expected to change: [app/routes/home.tsx](app/routes/home.tsx),
  [app/components/home/HomeButtons.tsx](app/components/home/HomeButtons.tsx),
  [app/utils/constants.ts](app/utils/constants.ts) (`VERSION_NUMBER`).
- No implementation edits made during grilling; awaiting Plan mode.
