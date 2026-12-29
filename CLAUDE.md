# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

DailyHands is a web app for practicing Singapore Sign Language (SgSL) signs. It is a React Router v8 framework-mode app (SSR enabled, React 19.3) with Tailwind CSS v4 and daisyUI 5. It is one folder of the larger "Project DailyHands" monorepo-style parent folder.

## Commands

```bash
npm run dev        # Start Vite dev server with HMR
npm run build      # react-router build -> ./build
npm run start      # Serve the production build (react-router-serve)
npm run typecheck  # react-router typegen && tsc
```

There is no test runner or linter configured. `typecheck` is the only static check.

Run `npm run typecheck` after route changes: React Router generates route types into `.react-router/types` (gitignored), and routes import them as `import type { Route } from "./+types/<route-name>"`. Without typegen those imports fail.

## Environment

`.env` (gitignored) provides:

- `VITE_SUPABASE_URL`, `VITE_SUPABASE_KEY` — Supabase client, exposed to the bundle via `import.meta.env` ([app/api/supabase.ts](app/api/supabase.ts))
- `KONAMI` — server-only secret; the passphrase that unlocks the site (used in [app/api/verify-konami.ts](app/api/verify-konami.ts) via `process.env.KONAMI`)

Assets (sign GIFs/stills) are hosted on ImageKit at `https://ik.imagekit.io/dailyhands/sign-images`, not in this repo. `STORAGE_URL` is hardcoded in [app/utils/constants.ts](app/utils/constants.ts); a commented-out Supabase Storage URL remains as an alternative.

## Architecture

### Routing and the access gate

Routes are declared centrally in [app/routes.ts](app/routes.ts) (config-based routing, not file-convention). The core app routes (`/`, `/bank`, `/hard-mode`) sit under [app/layouts/ProtectedRoute.tsx](app/layouts/ProtectedRoute.tsx), whose **clientLoader** gates access:

1. Reads a `konami` value from `localStorage`; missing → redirect to `/under-construction`.
2. POSTs it to the `/api/verify-konami` server action, which compares it to `process.env.KONAMI`.
3. HEADs a canary image on ImageKit to detect exceeded bandwidth; failure → redirect to `/error`.
4. Fire-and-forget GETs a random sign image from Supabase Storage to keep the free-tier project from pausing.

The user enters the passphrase on [app/routes/under-construction.tsx](app/routes/under-construction.tsx), which stores it in `localStorage` and then navigates home. Everything is invisible to a visitor until the passphrase is supplied — expect this when testing locally.

### Sign data pipeline

Signs live in [app/data/letterA.ts](app/data/letterA.ts) … `letterM.ts` (A–M so far, 922 entries). Each entry is built by two helpers in [app/utils/helpers.ts](app/utils/helpers.ts):

- `generateId(rootWord)` — deterministic 6-char uppercase ID: first 3 chars of the word plus 3 letters derived from a hash. IDs are derived from the sign name, so **renaming a sign changes its ID**, which is referenced by hard-mode exclusions and by the Supabase `signs` table.
- `getImages({ name, formatStatic, formatAnimated = "gif" })` — returns `{ imageAnimated: <storage>/<name>.<formatAnimated>, imageStatic: <storage>/<name>_1.<formatStatic> }`.

[app/utils/signList.ts](app/utils/signList.ts) aggregates everything: `RAW_LIST` (all signs), `SIGN_LIST` (minus `PROBLEM_IDS`), `HARD_MODE_LIST` (minus ambiguous/homograph `EXCLUDED_IDS`, keyed by ID), plus `AVAILABLE_LETTERS`/`AVAILABLE_TAGS`. Prefer these exports over importing letter files directly.

### Sign bank batches

Coverage is a contiguous alphabetical prefix of the NTU sign-bank index; the frontier is derived from stored `link` params, never configured. New signs are added one letter at a time with five commands in `tools/`: `signs:check`, `signs:preview`, `signs:edit`, `signs:build`, `signs:insert`. Their workspaces live in the sibling `sign-images/` folder (`batches/<batchId>/` records, `batches-preview/` and `batches-upload/` single-batch scratch). Read [tools/workflows/sign-bank.md](tools/workflows/sign-bank.md) before running a batch; the terms and the prefix rationale are in `.claude-context/GLOSSARY.md` and ADR 0001.

### Game modes and state

- [app/routes/home.tsx](app/routes/home.tsx) hosts CardTrio: shows a word and three sign cards; users pick one (correct = +3, wrong = −1).
- [app/routes/hard-mode.tsx](app/routes/hard-mode.tsx): shows a sign and asks the user to type the word; correct = +5, wrong = −3. Answer matching uses `getNormalised` (strips parentheticals, punctuation, case).
- Both share [app/components/Card.tsx](app/components/Card.tsx) (`simple` vs `spinner` variants) and preload the next round's GIF.
- Score is global via [app/context/AppContext.tsx](app/context/AppContext.tsx), persisted by [app/hooks/useSSRLocalStorage.ts](app/hooks/useSSRLocalStorage.ts), which deliberately defers reading `localStorage` ~10ms so SSR hydration isn't mismatched. Use this hook for any localStorage-backed state.

[app/root.tsx](app/root.tsx) wraps all routes in `AppProvider` + [app/components/NavbarMenu.tsx](app/components/NavbarMenu.tsx), a slide-down overlay menu (toggled from the navbar, state in `AppContext` as `isMenuOpen`) holding navigation (Home, Bank, Hard Mode) and the score reset.

### Bank and the Supabase sync

[app/routes/bank.tsx](app/routes/bank.tsx) renders a searchable grid of all signs. Its server-side `action` deletes every row in the `signs` table (`neq("id", 0)`) and re-inserts the submitted list. The "Update Signs" button that triggers this is only rendered when `IS_DEV` ([app/utils/constants.ts](app/utils/constants.ts)) — note `IS_DEV` can be hardcoded to `false` for production testing. This is the only write path to Supabase; the app otherwise reads local data.

### Styling

daisyUI components are used heavily (`btn`, `menu`, `input`, `progress`, `loading`). Tailwind classes are merged with `twMerge` rather than plain template strings when conditional. Theme setup is in [app/app.css](app/app.css). Page metadata is built with `createMeta` in [app/utils/meta.ts](app/utils/meta.ts).

### Deployment

Multi-stage [Dockerfile](Dockerfile) (node:24-alpine) builds and runs `npm run start`; the app is also deployed on Vercel with `@vercel/analytics` and `@vercel/speed-insights` embedded in `root.tsx`.

## Conventions

- Path alias `~/*` → `app/*` (tsconfig `paths`).
- `VERSION_NUMBER` in [app/utils/constants.ts](app/utils/constants.ts) is displayed site-wide and should be bumped in the same change as any notable feature; the README keeps a matching changelog.

## Working Style

- In any grilling session — `/grilling`, the `grill-with-docs` skill, or any request to be grilled — ask exactly **one question at a time** and wait for the answer before asking the next. Do not batch multiple questions into a round, and ignore the skills' default multi-question round format.
- After a grilling session, if the task involves coding, the user will enter Plan mode manually. Do not start any edits after the grilling — stop once shared understanding is reached and wait for the plan.
- Grilling and `grill-with-docs` sessions keep the current shared understanding in `.claude-context/CONTEXT.md`. Edit or fully rewrite that file in place — do not create task-named md files at the `.claude-context/` root. GLOSSARY.md and ADRs may still be updated.
