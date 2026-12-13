import fs from "node:fs";
import path from "node:path";

import { generateId } from "./ids.mjs";

/**
 * Resolve the editor's exported cards into the exact entries the build and
 * insert steps use.
 *
 * Three kinds:
 *  - own:         the chosen variant has its own GIF + Step 1.
 *  - alias:       reuse another entry's images (new card or existing entry).
 *  - placeholder: the site page is empty; use the shared not_found assets.
 *
 * Two resolution modes:
 *  - build (`previewVariants`): verify each own card's chosen variant against
 *    the downloaded previews, optionally checking the files exist.
 *  - insert (`buildRows`): verify against the durable `manifest.csv` written by
 *    the build, so insertion still works after the preview scratch is cleared.
 */
export function resolveEntries({
  cards,
  previewVariants = {},
  buildRows = null,
  dataEntries,
  previewDir = null,
  assetsDir = null,
  checkFiles = true,
}) {
  const problems = [];
  const included = cards.filter((card) => card.include);
  const byName = new Map(cards.map((card) => [card.name, card]));
  const existingByName = new Map();
  const existingByBase = new Map();
  const buildByName = new Map((buildRows || []).map((row) => [row.name, row]));
  const usingBuild = Array.isArray(buildRows);

  for (const entry of dataEntries) {
    if (!existingByName.has(entry.name)) existingByName.set(entry.name, entry);
    if (!existingByBase.has(entry.base)) existingByBase.set(entry.base, entry);
  }

  const resolved = new Map();

  function missingFile(file, label) {
    if (!checkFiles || !previewDir) return;
    if (!fs.existsSync(path.join(previewDir, file))) {
      problems.push(`${label}: file not found (${file})`);
    }
  }

  function resolveCard(card, stack) {
    if (resolved.has(card.word)) return resolved.get(card.word);
    if (stack.includes(card.word)) {
      problems.push(`${card.name}: circular alias`);
      return null;
    }

    const id = generateId(card.name);
    if (card.id && card.id !== id) {
      problems.push(`${card.name}: exported ID ${card.id} != generateId ${id}`);
    }

    let resolvedEntry;

    if (card.placeholder) {
      resolvedEntry = {
        kind: "placeholder",
        base: "not_found",
        formatStatic: "png",
        formatAnimated: "gif",
      };
      if (checkFiles && assetsDir) {
        for (const file of ["not_found.gif", "not_found_1.png"]) {
          if (!fs.existsSync(path.join(assetsDir, file))) {
            problems.push(`${card.name}: placeholder missing ${path.join(assetsDir, file)}`);
          }
        }
      }
    } else if (card.aliasOf) {
      const targetCard = byName.get(card.aliasOf);
      if (targetCard) {
        const target = resolveCard(targetCard, [...stack, card.word]);
        if (!target) return null;
        resolvedEntry = {
          kind: "alias",
          base: target.base,
          formatStatic: target.formatStatic,
          formatAnimated: target.formatAnimated,
        };
      } else {
        const target = existingByName.get(card.aliasOf);
        if (!target) {
          problems.push(`${card.name}: alias target "${card.aliasOf}" not found`);
          return null;
        }
        resolvedEntry = {
          kind: "alias",
          base: target.base,
          formatStatic: target.fmt,
          formatAnimated: target.animatedFmt,
        };
      }
    } else {
      const cardVariants = Array.isArray(card.variants) ? card.variants : [];
      const variantLabel =
        cardVariants.length === 1 ? cardVariants[0] : card.variant;
      if (!variantLabel) {
        problems.push(`${card.name}: no variant chosen`);
        return null;
      }
      if (!cardVariants.includes(variantLabel)) {
        problems.push(`${card.name}: variant ${variantLabel} is not on the card`);
        return null;
      }

      if (usingBuild) {
        const row = buildByName.get(card.name);
        if (!row) {
          problems.push(`${card.name}: not in the build manifest — run signs:build`);
          return null;
        }
        if (row.kind !== "own") {
          problems.push(`${card.name}: build row is ${row.kind}, expected own`);
          return null;
        }
        if (row.base !== card.base) {
          problems.push(
            `${card.name}: base ${card.base} differs from built base ${row.base} — rebuild`,
          );
          return null;
        }
        if (row.variant && row.variant !== variantLabel) {
          problems.push(
            `${card.name}: variant ${variantLabel} differs from built ${row.variant} — rebuild`,
          );
          return null;
        }
        resolvedEntry = {
          kind: "own",
          base: card.base,
          formatStatic: row.format_static,
          formatAnimated: row.output_format === "gif" ? "gif" : "webp",
          variant: variantLabel,
          gifFile: row.gif_file,
          stillFile: row.still_file,
          stillExt: row.format_static,
        };
      } else {
        const preview = previewVariants[variantLabel];
        if (!preview) {
          problems.push(`${card.name}: variant ${variantLabel} has no preview`);
          return null;
        }
        for (const [kind, file] of [
          ["GIF", preview.gifFile],
          ["Step 1", preview.stillFile],
        ]) {
          if (!file) {
            problems.push(`${card.name}: ${kind} file missing from manifest`);
            continue;
          }
          missingFile(file, `${card.name}: ${kind}`);
        }
        resolvedEntry = {
          kind: "own",
          base: card.base,
          formatStatic: preview.stillExt,
          // Decided by build-upload-set from the source GIF size.
          formatAnimated: null,
          variant: variantLabel,
          gifFile: preview.gifFile,
          stillFile: preview.stillFile,
          stillExt: preview.stillExt,
        };
      }
    }

    const entry = { ...card, ...resolvedEntry, id };
    resolved.set(card.word, entry);
    return entry;
  }

  const entries = included
    .map((card) => resolveCard(card, []))
    .filter(Boolean)
    .sort((a, b) => a.name.localeCompare(b.name));

  // Names and IDs must be unique across the whole insertion.
  const nameCount = new Map();
  const idCount = new Map();
  for (const entry of entries) {
    const key = entry.name.toLowerCase();
    nameCount.set(key, (nameCount.get(key) || 0) + 1);
    idCount.set(entry.id, (idCount.get(entry.id) || 0) + 1);
  }
  for (const [key, count] of nameCount) {
    if (count > 1) problems.push(`duplicate name: ${key}`);
  }
  for (const [id, count] of idCount) {
    if (count > 1) problems.push(`duplicate ID: ${id}`);
  }

  // Base groups: at most one own entry per base; aliases must point at it.
  const baseGroups = new Map();
  for (const entry of entries) {
    if (!baseGroups.has(entry.base)) baseGroups.set(entry.base, []);
    baseGroups.get(entry.base).push(entry);
  }
  for (const [base, group] of baseGroups) {
    const own = group.filter((entry) => entry.kind === "own");
    if (own.length > 1) {
      problems.push(
        `base ${base} is claimed by ${own.map((entry) => entry.name).join(", ")}`,
      );
    }
    if (own.length === 0 && group.length > 1) {
      problems.push(`base ${base} has ${group.length} aliases and no owner`);
    }
    if (own.length === 1) {
      for (const alias of group.filter((entry) => entry.kind === "alias")) {
        if (alias.aliasOf !== own[0].name) {
          problems.push(
            `${alias.name}: base ${base} is owned by ${own[0].name}, not ${alias.aliasOf}`,
          );
        }
      }
    }
  }

  // New bases may not collide with the existing bank.
  for (const entry of entries.filter((entry) => entry.kind === "own")) {
    if (existingByBase.has(entry.base)) {
      problems.push(
        `${entry.name}: base ${entry.base} already exists (${existingByBase.get(entry.base).name})`,
      );
    }
  }

  return { entries, problems };
}
