# Hard Mode exclusions — same-answer aliases

Date: 2026-12-31
Status: **Implemented** (`EXCLUDED_IDS` now holds the 48 remaining IDs).

Hard Mode checks the typed answer with `getNormalised(input) ===
getNormalised(round.answer)` ([hard-mode.tsx](../../app/routes/hard-mode.tsx),
[helpers.ts](../../app/utils/helpers.ts)), so entries that differ only in a
parenthetical (`Search (Noun)` / `Search (Verb)`) accept the same typed word.
`EXCLUDED_IDS` in [signList.ts](../../app/utils/signList.ts) currently holds 62
IDs, added by the batch alias workflow ("defer to the original in Hard Mode").

## Findings

- **14** excluded entries share a base/image with an included entry whose
  normalised answer is identical:
  `BRAOPG` Branch (Verb), `CHAEOL` Chase (Noun), `ORCTFQ` Orchard (Singapore),
  `PAIXDV` Paint (Noun), `PARYLI` Park (Verb), `PLAVGF` Plan (Verb),
  `PLAYCP` Plant (Verb), `PLAOGJ` Play (Noun), `PREXMT` Present (Verb),
  `PROCSM` Protest (Noun), `RACZVL` Race (Sports), `REBGVD` Rebel (Noun),
  `SEAUMD` Search (Noun), `SPOHAH` Sponsor (Noun).
- **48** excluded entries share an image with an entry whose answer normalises
  differently (e.g. Feet/Foot, Scare/Scared, Sleepy/Sleep, Able/Can,
  Film/Cinema/Movie), plus `AtQENB`-style singletons like At sign (Symbol),
  International Week of Deaf People, International Week of the Deaf.
- Hard Mode already includes 21 image groups with more than one entry in the
  pool (Calm (Adj)/Calm (Noun), Care (Noun)/Care (Verb), Catch (Noun)/Catch
  (Verb), Fire/Fire (Noun), Foot/Foot (Unit), …), all same-normalised-answer
  pairs — so the 14 exclusions are inconsistent with existing behaviour.

## Decisions

- **Remove the 14 same-answer IDs from `EXCLUDED_IDS`.** They become ordinary
  Hard Mode pool entries, like the existing Calm/Care/Catch pairs: the shared
  image can be drawn once per entry and both accept the same typed word. No
  change to matching logic or pool construction.
- **Keep the other 48 excluded** for now. Accepting alternative normalised
  names for a different-answer image pair (or deduping the pool by image) is a
  separate design decision, out of scope for this change.
