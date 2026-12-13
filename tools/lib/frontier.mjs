import fs from "node:fs";

import { loadEntries } from "./data.mjs";
import {
  INDEX_URL,
  fetchText,
  normaliseParam,
  parseIndex,
} from "./site.mjs";
import { SITE_WORD_ALIASES } from "./aliases.mjs";

/**
 * Every `frm-word` param stored in app/data, normalised.
 *
 * Links are the authoritative mapping from a bank entry to a site word; display
 * names can drift. Entries with a shared base (e.g. Feet/Foot/Foot (Unit)) all
 * count, even though they point at the same page.
 */
export function storedParams(dataDir) {
  const covered = new Set();
  for (const entry of loadEntries(dataDir)) {
    let param;
    try {
      param = new URL(entry.link).searchParams.get("frm-word");
    } catch {
      continue;
    }
    if (param) covered.add(normaliseParam(param));
  }
  return covered;
}

export async function fetchIndex({ indexPath } = {}) {
  if (indexPath) {
    return fs.readFileSync(indexPath, "utf8");
  }
  return fetchText(INDEX_URL, { timeout: 90_000, retries: 4 });
}

/**
 * Work out how far the bank's contiguous coverage reaches.
 *
 * - `frontierIndex` is the last site word with a stored link (or a known
 *   alias). Everything at or before it is the "covered range".
 * - `gaps` are uncovered words inside that range: a real bug, not a planned
 *   batch. They can only appear if a later word was inserted before its
 *   predecessors.
 * - `nextWord` / `nextLetter` / `nextBatchWords` are the immediate frontier
 *   chunk: every uncovered word of the next letter, in site order.
 * - `remainingByLetter` counts every uncovered word after the frontier.
 */
export function computeFrontier({
  words,
  covered,
  aliases = SITE_WORD_ALIASES,
}) {
  const unique = [];
  const seen = new Set();
  for (const word of words) {
    const key = normaliseParam(word.param);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push({ ...word, key });
  }

  const isCovered = (word) =>
    covered.has(word.key) || aliases.has(word.key);

  let frontierIndex = -1;
  for (let index = 0; index < unique.length; index++) {
    if (isCovered(unique[index])) frontierIndex = index;
  }

  const gaps = [];
  for (let index = 0; index <= frontierIndex; index++) {
    if (!isCovered(unique[index])) gaps.push(unique[index]);
  }

  const missing = unique
    .slice(frontierIndex + 1)
    .filter((word) => !isCovered(word));

  const nextWord = missing[0] || null;
  const nextLetter = nextWord ? nextWord.key.charAt(0) : null;
  const nextBatchWords = nextWord
    ? missing.filter((word) => word.key.charAt(0) === nextLetter)
    : [];

  const remainingByLetter = {};
  for (const word of missing) {
    const letter = word.key.charAt(0);
    remainingByLetter[letter] = (remainingByLetter[letter] || 0) + 1;
  }

  return {
    words: unique,
    frontierIndex,
    frontierWord: frontierIndex >= 0 ? unique[frontierIndex] : null,
    gaps,
    missing,
    nextWord,
    nextLetter,
    nextBatchWords,
    remainingByLetter,
  };
}

/** Human-readable letter label for a frontier letter (`m` → `letterM`). */
export const letterBatchId = (letter) =>
  `letter${String(letter).toUpperCase()}`;
