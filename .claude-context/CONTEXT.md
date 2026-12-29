# Temporary passphrase bypass — shared understanding

Date: 2026-12-29
Status: **Shared understanding reached (grilling session). Rearrangement applied;
protection still ON.** (Supersedes the earlier `IS_PROTECTED` flag idea.)

Goal: temporarily open the site so visitors no longer need the `konami`
passphrase to use it, with a simple toggle to protect it again.

## Decisions

- **Toggle = a contiguous comment-out block** in `ProtectedRoute.tsx`, not a
  constant flag. The loader is rearranged so all konami logic sits in one
  region bracketed by `===== Konami check …` / `===== End konami check =====`
  markers. Open = toggle line comments on that block; close = toggle back.
- **Block contents** (`app/layouts/ProtectedRoute.tsx`, currently lines 15–30):
  reading `localStorage["konami"]`, missing-value redirect to
  `/under-construction`, `safeJsonParse`, the `verify-konami` POST, and the
  invalid-result redirect.
- **Canary and keep-alive keep running** in both states. The ImageKit canary
  HEAD is started as `canaryPromise` before the konami block and awaited at
  the bandwidth check after it (was previously in a shared `Promise.all`).
  The Supabase ping is unchanged and fire-and-forget.
- **`/under-construction` stays untouched**: still a registered route, still
  shows the passphrase form if visited directly; its flow still works to
  store a passphrase ahead of re-closing.
- **`routes.ts` is back to the original** `layout("layouts/ProtectedRoute.tsx",
  …)` block (the earlier inline-routes edit was reverted).
- **Small cleanup applied**: the canary check clears `last_error_debug` first
  and drops the `else` (same behaviour, error path overwrites the key before
  redirecting).
- **No `VERSION_NUMBER` bump and no README changelog edit**; no ADR (trivial,
  reversible).

## Files touched

- `app/layouts/ProtectedRoute.tsx` — rearranged loader with the contiguous
  konami block; canary awaited after it; `else` flattened.
- `app/routes.ts` — restored to original (no net change).
- `.claude-context/CONTEXT.md` — this file.

## Notes

- While the block is commented out, `safeJsonParse` shows as an unused-import
  hint (`noUnusedLocals` is not enabled, so typecheck still passes).
- `apiRequest` always resolves (internal try/catch), so the early-started
  `canaryPromise` cannot become an unhandled rejection when the konami block
  returns early.
