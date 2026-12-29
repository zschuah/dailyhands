# Learn fade transition — flicker fix + Start fade-in

Date: 2026-12-29
Status: **Implemented.**

Problem: sign-to-sign transitions in Learn (`app/routes/learn.tsx`) hard-cut
and flicker, especially for animated GIFs. Hard Mode already softens its swap
with a 500ms fade-out/fade-in around the section.

## Decisions

- **Fade only — no preload.** Keep the existing loading behavior (static
  frame + spinner while the GIF loads) and accept that a slow/uncached GIF may
  show the spinner inside the faded-in card. No `preload()` call, no change to
  `Card`, no earlier shuffle.
- **What fades**: on Next, only `Card` + option buttons fade out/in
  (`isFadingOut` inner wrapper). Hand-icon row and `ProgressLinear` stay solid
  (they're session-level status, not the question being replaced); they still
  update at the 500ms swap moment since they derive from `studyList`. The Exit
  link fades with the inner wrapper (`opacity-0`/`pointer-events-none`). The
  `LearnDrawer` and its backdrop stay outside.
- **Start fade-in**: an outer wrapper around all question content (icons,
  progress, Card, options) keeps `animate-[fadeIn_0.5s_ease-in]`, so
  everything still fades in together on Start.
- **Trigger**: on Next from `LearnDrawer` (both correct and wrong paths).
  "Finished" still just navigates — no fade. On the wrong path, skip the fade
  when the shuffle leaves the same word on top.
- **Timing**: fade-out starts immediately on Next, in parallel with the
  drawer's 300ms close; swap the word at 500ms (`opacity-0`), then fade back
  in. Total transition 500ms, matching Hard Mode.
- **Locking**: options are disabled / non-interactive and clicks on
  Next/backdrop are ignored for the 500ms fade (guards in the handlers too).
- **Placement**: implemented inline in `app/routes/learn.tsx`, mirroring Hard
  Mode's `isFadingOut` state + `setTimeout(500)` pattern. No shared
  hook/component yet.
- **Effects order**: all `useEffect`s live after the handler functions; the
  `shouldRedirect` early return sits after the hooks, right before the JSX.
- **Start**: on clicking Start, the preview content disappears immediately
  and the outer question wrapper mounts with the existing `fadeIn` keyframes
  (`animate-[fadeIn_0.5s_ease-in]`, opacity + 8px rise) — the same entrance
  as the page's initial content. No preview exit fade; Exit stays put.
  Options are not locked during the entrance fade.
- **Version**: v0.8.6 (`VERSION_NUMBER` bumped; README changelog untouched).

## Notes

- Fade timer is a plain `setTimeout(..., 500)` with no unmount cleanup, like
  Hard Mode (pending setState after unmount is a no-op in React 19).
- No ADR or GLOSSARY changes.
