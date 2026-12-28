# Sign coverage advances as a contiguous letter prefix

After Phases 1–4 closed the `Able…Movie` range, the bank held 902 entries and
had to be extended to the remaining ~675 site words. We decided that coverage
must remain a **contiguous alphabetical prefix**, that the frontier is derived
from stored `link` params rather than a configured range, and that work proceeds
in **letter-scoped batches** (`letterM`, then `letterN`, …). Previously the
range lived in a hardcoded `RANGE_END = "movie"`, which drifted from the data and
made "missing" ambiguous.

## Considered Options

- A config or constant range end: easy to run, but duplicates the data and can
  drift; the stale `FRORO` hard-mode exclusion shows how that fails.
- Arbitrary word ranges or hand-picked lists: more flexible per run, but breaks
  the prefix invariant and makes the quick check and the batch pipeline disagree
  about what "missing" means.

## Consequences

- A later letter cannot start before the previous one is complete; `check-signs`
  refuses instead of silently skipping ahead.
- Amended 2026-12-28: a Letter batch draws at most 30 Remaining Words from the
  next letter (`FRONTIER_BATCH_LIMIT` in `tools/lib/frontier.mjs`), so a large
  letter advances the frontier in several batches (`letterN`, `letterN2`, …).
  The prefix invariant and data-derived frontier are unchanged. Missing Word
  batches are not capped, since they repair a coverage bug in one pass.
- The data is the single source of coverage, so the quick check and the batch
  pipeline share one definition.
- Two site words are deliberate aliases (the Foot pair) and are excluded from
  "missing"; they are not represented as links in the data.
- Batch records accumulate under `sign-images/batches/<batchId>/`; previews and
  upload sets are single-batch scratch, so completed batches leave no large
  leftovers.
