# Temporary client-side gate — v0.8.3

Date: 2026-12-29
Status: **Implemented (grilling session + plan). Protection via client prompt ON.**
(Supersedes the earlier "comment out and open to everyone" plan.)

Goal: temporarily open the site with a simple browser prompt instead of the
server-side `konami` passphrase, accepting that the password is readable in the
client bundle — a speed bump for casual visitors, not a secret.

## Decisions

- **Old konami block stays in the file, commented out**, between its
  `===== Konami check …` / `===== End konami check =====` markers in
  `app/layouts/ProtectedRoute.tsx`. Restoring the real `KONAMI` gate later =
  uncomment that block, comment the new one.
- **New client gate sits immediately after the old block**, between its own
  `===== Client-side gate …` / `===== End client-side gate =====` markers,
  entirely in `ProtectedRoute.tsx`.
- **Mechanism**: `window.prompt()` inside `clientLoader`, comparing against a
  `PASS` constant defined in the gate block in `ProtectedRoute.tsx`
  (`"learnsgsl"`). Correct answer → store `PASS` in
  `localStorage["konami2"]` and continue; cancel or any other input →
  `redirect("/under-construction")`.
- **Remembered in `localStorage`**: if `konami2` equals the current
  `PASS`, skip the prompt. So the gate asks once per browser, not on every
  navigation between `/`, `/bank`, `/hard-mode`. Changing `PASS` re-locks
  everyone, since the stored value no longer matches.
- **Old `konami` key is ignored** while the server block is commented out;
  existing users with it stored will still be prompted for `"learnsgsl"`.
- **`/under-construction` stays untouched**: its form still posts to
  `/api/verify-konami` (server `KONAMI`), so a mistyper lands on a dead end and
  returns by navigating to `/` (re-prompt). It remains the path for the real
  passphrase when protection is restored.
- **Canary and keep-alive unchanged**: start before the gate, canary awaited
  after (bandwidth check), Supabase ping fire-and-forget.
- **Version bumped to v0.8.3** in `app/utils/constants.ts` with a README
  changelog entry; no ADR.
- `.claude-context/GLOSSARY.md` needs no term (temporary gate, not domain
  vocabulary).

## Files touched

- `app/layouts/ProtectedRoute.tsx` — konami block commented out; client-side
  gate block added.
- `app/utils/constants.ts` — `VERSION_NUMBER` → `v0.8.3`.
- `README.md` — v0.8.3 changelog line.
- `.claude-context/CONTEXT.md` — this file.

## Notes

- `safeJsonParse` is unused while the old block is commented (`noUnusedLocals`
  is off, so typecheck still passes).
- `clientLoader` on the layout re-runs on child-route navigations; the
  `konami2` check prevents repeated prompts.
- The stored value is the passphrase itself (not a boolean), so rotating `PASS`
  invalidates prior unlocks. The key was renamed from `isSiteUnlocked` to
  `konami2` to reflect that and to pair with the old `konami` key.
- The loop-on-wrong-prompt idea was discussed and not adopted: a wrong answer
  or cancel still redirects to `/under-construction`.
