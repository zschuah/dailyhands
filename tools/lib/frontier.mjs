import fs from "node:fs";

import { batchIdFromLetter } from "./batch.mjs";
import { loadEntries } from "./data.mjs";
import {
  INDEX_URL,
  fetchText,
  normaliseParam,
  parseIndex,
} from "./site.mjs";
import { WORD_ALIASES } from "./aliases.mjs";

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
 * - `frontierIndex` is the last site word with a stored link (or a known word
 *   alias). Everything at or before it is the "covered range".
 * - `missing` are uncovered words inside that range: a real bug, not planned
 *   work. They can only appear if a later word was inserted before its
 *   predecessors.
 * - `nextWord` / `nextLetter` / `nextBatchWords` are the immediate frontier
 *   chunk: every remaining word of the next letter, in site order.
 * - `remainingByLetter` counts every remaining word after the frontier.
 */
export function computeFrontier({
  words,
  covered,
  wordAliases = WORD_ALIASES,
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
    covered.has(word.key) || wordAliases.has(word.key);

  let frontierIndex = -1;
  for (let index = 0; index < unique.length; index++) {
    if (isCovered(unique[index])) frontierIndex = index;
  }

  const missing = [];
  for (let index = 0; index <= frontierIndex; index++) {
    if (!isCovered(unique[index])) missing.push(unique[index]);
  }

  const remaining = unique
    .slice(frontierIndex + 1)
    .filter((word) => !isCovered(word));

  const nextWord = remaining[0] || null;
  const nextLetter = nextWord ? nextWord.key.charAt(0) : null;
  const nextBatchWords = nextWord
    ? remaining.filter((word) => word.key.charAt(0) === nextLetter)
    : [];

  const remainingByLetter = {};
  for (const word of remaining) {
    const letter = word.key.charAt(0);
    remainingByLetter[letter] = (remainingByLetter[letter] || 0) + 1;
  }

  return {
    words: unique,
    frontierIndex,
    frontierWord: frontierIndex >= 0 ? unique[frontierIndex] : null,
    missing,
    remaining,
    nextWord,
    nextLetter,
    nextBatchWords,
    remainingByLetter,
  };
}

/** Batch id for a frontier letter (`m` → `261216-letterM`, dated today). */
export const letterBatchId = (letter, date = new Date()) =>
  batchIdFromLetter(letter, date);
