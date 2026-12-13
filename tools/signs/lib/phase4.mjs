import fs from "node:fs";
import path from "node:path";

import { generateId } from "./ids.mjs";

/**
 * Resolve the Phase 3 export into the exact entries Phase 4 will build and
 * insert.
 *
 * Three kinds:
 *  - own:         the entry's chosen variant has its own GIF + Step 1.
 *  - alias:       reuse another entry's images (new card or existing entry).
 *  - placeholder: the site page is empty; use the not_found assets.
 */
export function resolveEntries({
  cards,
  previewVariants,
  dataEntries,
  signImages,
}) {
  const problems = [];
  const included = cards.filter((card) => card.include);
  const byName = new Map(cards.map((card) => [card.name, card]));
  const existingByName = new Map();
  const existingByBase = new Map();

  for (const entry of dataEntries) {
    if (!existingByName.has(entry.name)) existingByName.set(entry.name, entry);
    if (!existingByBase.has(entry.base)) existingByBase.set(entry.base, entry);
  }

  const previewDir = path.join(signImages, "phase3-preview");
  const resolved = new Map();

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
      for (const file of ["not_found.gif", "not_found_1.png"]) {
        const source = path.join(signImages, "260705_meeting", file);
        if (!fs.existsSync(source)) {
          problems.push(`${card.name}: placeholder missing ${source}`);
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
      const variantLabel =
        card.variants.length === 1 ? card.variants[0] : card.variant;
      if (!variantLabel) {
        problems.push(`${card.name}: no variant chosen`);
        return null;
      }
      if (!card.variants.includes(variantLabel)) {
        problems.push(`${card.name}: variant ${variantLabel} is not on the card`);
        return null;
      }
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
        if (!fs.existsSync(path.join(previewDir, file))) {
          problems.push(`${card.name}: ${kind} file not found (${file})`);
        }
      }
      resolvedEntry = {
        kind: "own",
        base: card.base,
        formatStatic: preview.stillExt,
        formatAnimated: "webp",
        variant: variantLabel,
        gifFile: preview.gifFile,
        stillFile: preview.stillFile,
        stillExt: preview.stillExt,
      };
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
