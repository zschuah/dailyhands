/**
 * Word aliases: site-index words that are deliberately covered without a
 * stored link of their own.
 *
 * The bank's `Feet`, `Foot` and `Foot (Unit)` entries all point at
 * `Foot (Body part)` because the site depicts the same sign and that clip was
 * chosen for quality. The index still lists the two words below, so a plain
 * "site words minus stored link params" diff reports them as missing forever.
 * They are not missing: every meaning is covered.
 *
 * Keys are normalised with `normaliseParam`.
 */
export const WORD_ALIASES = new Set([
  "feet (body part)",
  "foot (unit of measurement)",
]);
