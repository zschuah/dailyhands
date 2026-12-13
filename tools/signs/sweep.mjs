#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { loadBases, sortedBases } from "./lib/data.mjs";
import { fetchText, parseSignPage } from "./lib/site.mjs";
import { diffImages, downloadBuffer, extFrom } from "./lib/images.mjs";
import {
  AMBIGUOUS_COLUMNS,
  ERROR_COLUMNS,
  PHASE1_COLUMNS,
  mergeRows,
  readCsv,
  writeCsv,
} from "./lib/manifest.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, "../..");
const DATA_DIR = path.join(REPO_ROOT, "app", "data");
const DEFAULT_SIGN_IMAGES = path.resolve(REPO_ROOT, "..", "sign-images");

const LOCAL_STILLS = "260705_meeting";
const OUTPUT_FOLDER = "261213_movie";
const STILL_EXTS = ["jpg", "jpeg", "png", "webp"];
const MATCH_THRESHOLD = 2;

function usage() {
  console.log(`Phase 1 — re-acquire sign sources (Able…Movie)

Usage: node tools/signs/sweep.mjs [options]

  --dry-run             Parse, match, and report without writing anything
  --only base1,base2    Limit to image bases (e.g. can,date_time,foot,last)
  --limit N             Process at most N bases
  --force               Re-download even when resume says a base is done
  --choices FILE        JSON map { "<base>": "<variant label>" } for ambiguous bases
  --sign-images PATH    sign-images folder (default ../../../sign-images)
  --concurrency N       Parallel page workers (default 4)

Exit codes: 0 = ok, 1 = errors, 2 = ambiguous bases pending a choice.`);
}

function parseArgs(argv) {
  const options = {
    dryRun: false,
    force: false,
    limit: Infinity,
    only: null,
    choicesPath: null,
    signImages: DEFAULT_SIGN_IMAGES,
    concurrency: 4,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    switch (arg) {
      case "--dry-run":
        options.dryRun = true;
        break;
      case "--force":
        options.force = true;
        break;
      case "--limit":
        options.limit = Number(argv[++i]);
        break;
      case "--only":
        options.only = new Set(
          argv[++i]
            .split(",")
            .map((value) => value.trim())
            .filter(Boolean),
        );
        break;
      case "--choices":
        options.choicesPath = path.resolve(argv[++i]);
        break;
      case "--sign-images":
        options.signImages = path.resolve(argv[++i]);
        break;
      case "--concurrency":
        options.concurrency = Math.max(1, Number(argv[++i]));
        break;
      case "--help":
      case "-h":
        usage();
        process.exit(0);
        break;
      default:
        throw new Error(`unknown argument: ${arg}`);
    }
  }

  if (!Number.isFinite(options.limit)) options.limit = Infinity;
  return options;
}

function findStill(directory, base) {
  for (const ext of STILL_EXTS) {
    const file = path.join(directory, `${base}_1.${ext}`);
    if (fs.existsSync(file)) return file;
  }
  return null;
}

function hasOutput(outDir, base) {
  return (
    fs.existsSync(path.join(outDir, `${base}.gif`)) &&
    Boolean(findStill(outDir, base))
  );
}

async function processBase(entry, context) {
  const { options, outDir, localStillsDir, choices } = context;
  const row = {
    base: entry.base,
    entries: entry.names.join("; "),
    site_page: entry.link,
    declared_fmt: entry.fmt,
  };

  let localStill = null;
  try {
    if (!entry.link) throw new Error("no stored link");
    if (!entry.special) {
      localStill = findStill(localStillsDir, entry.base);
      if (!localStill) throw new Error("missing local Step 1 still");
    }

    const html = await fetchText(entry.link);
    const page = parseSignPage(html);
    if (page.empty) throw new Error("page has no sign content");
    row.variants = page.variants.length;

    // Download every variant's Step 1 once; it is both the fingerprint and the
    // still we write for the chosen variant.
    const variants = [];
    for (const variant of page.variants) {
      if (!variant.steps.length) {
        variants.push({ ...variant, step1Buffer: null, step1Type: null });
        continue;
      }
      const step = await downloadBuffer(variant.steps[0]);
      variants.push({
        ...variant,
        step1Buffer: step.buffer,
        step1Type: step.contentType,
      });
    }

    let chosen = null;
    let diffs = [];

    if (entry.special === "last") {
      chosen = variants.find((variant) =>
        variant.label.toLowerCase().startsWith("last_b"),
      );
      if (!chosen) throw new Error("LAST_b variant not found");
    } else if (choices[entry.base]) {
      const wanted = String(choices[entry.base]).toLowerCase();
      chosen =
        variants.find((variant) => variant.label.toLowerCase() === wanted) ||
        variants.find((variant) =>
          variant.label.toLowerCase().includes(wanted),
        );
      if (!chosen) {
        throw new Error(`choice "${choices[entry.base]}" matched no variant`);
      }
    } else if (variants.length === 1) {
      chosen = variants[0];
    } else {
      for (const variant of variants) {
        if (!variant.step1Buffer) continue;
        diffs.push({
          label: variant.label,
          diff: await diffImages(localStill, variant.step1Buffer),
          step1: variant.steps[0],
        });
      }
      const matches = diffs.filter((item) => item.diff <= MATCH_THRESHOLD);
      if (matches.length === 1) {
        chosen = variants.find(
          (variant) => variant.label === matches[0].label,
        );
        row.match_diff = matches[0].diff;
      } else {
        row.status = "ambiguous";
        return {
          kind: "ambiguous",
          row,
          variants,
          diffs,
          localStill,
          reason: matches.length
            ? `${matches.length} variants matched`
            : "no variant matched",
        };
      }
    }

    if (!chosen) throw new Error("no variant selected");

    let step1Buffer = chosen.step1Buffer;
    let stillExt = chosen.step1Buffer
      ? extFrom(chosen.step1Type, chosen.steps[0])
      : null;

    if (!step1Buffer) {
      // Some variants have an empty Units section. Fall back to the still the
      // user already captured for this sign.
      if (!localStill) {
        throw new Error(
          `variant "${chosen.label}" has no Step 1 image on the site`,
        );
      }
      step1Buffer = fs.readFileSync(localStill);
      stillExt = path.extname(localStill).slice(1).toLowerCase();
    }

    row.variant_label = chosen.label;
    row.gif_url = chosen.gif;
    row.step1_url = chosen.steps[0] || "";
    row.steps = chosen.steps.join(" | ");
    row.status = "ok";

    if (!options.dryRun) {
      const gif = await downloadBuffer(chosen.gif);
      fs.writeFileSync(path.join(outDir, `${entry.base}.gif`), gif.buffer);
      fs.writeFileSync(
        path.join(outDir, `${entry.base}_1.${stillExt}`),
        step1Buffer,
      );
      row.gif_bytes = gif.buffer.length;
      row.still_ext = stillExt;
    }

    return { kind: "ok", row };
  } catch (error) {
    row.status = "error";
    return { kind: "error", row, reason: error.message, localStill };
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2));

  const signImages = options.signImages;
  const localStillsDir = path.join(signImages, LOCAL_STILLS);
  const outDir = path.join(signImages, OUTPUT_FOLDER);
  const manifestPath = path.join(signImages, "manifest.csv");
  const ambiguousPath = path.join(signImages, "phase1-ambiguous.csv");
  const errorsPath = path.join(signImages, "phase1-errors.csv");

  if (!fs.existsSync(localStillsDir)) {
    throw new Error(`local stills folder not found: ${localStillsDir}`);
  }

  const choices = options.choicesPath
    ? JSON.parse(fs.readFileSync(options.choicesPath, "utf8"))
    : {};

  const allBases = sortedBases(loadBases(DATA_DIR));
  let bases = allBases;

  if (options.only) {
    const known = new Set(allBases.map((entry) => entry.base));
    const unknown = [...options.only].filter((base) => !known.has(base));
    if (unknown.length) {
      console.warn(`[warn] unknown bases ignored: ${unknown.join(", ")}`);
    }
    bases = allBases.filter((entry) => options.only.has(entry.base));
  }
  if (Number.isFinite(options.limit)) bases = bases.slice(0, options.limit);

  const existing = readCsv(manifestPath);
  const existingByBase = new Map(
    existing.rows.map((row) => [row.base, row]),
  );

  const queue =
    options.force || options.dryRun
      ? bases
      : bases.filter((entry) => {
          const row = existingByBase.get(entry.base);
          return row?.status !== "ok" || !hasOutput(outDir, entry.base);
        });

  const skipped = bases.length - queue.length;
  console.log(
    `Phase 1: ${bases.length} bases selected, ${queue.length} to process, ${skipped} skipped (resume).`,
  );
  if (options.dryRun) console.log("[dry-run] no files will be written.");

  if (!options.dryRun) fs.mkdirSync(outDir, { recursive: true });

  const results = new Array(queue.length);
  let next = 0;
  let completed = 0;
  const startedAt = Date.now();

  async function worker() {
    while (true) {
      const index = next++;
      if (index >= queue.length) return;
      const entry = queue[index];
      const result = await processBase(entry, {
        options,
        outDir,
        localStillsDir,
        choices,
      });
      results[index] = result;
      completed++;
      const elapsed = ((Date.now() - startedAt) / 1000).toFixed(0);
      const detail =
        result.kind === "ok"
          ? ` ${result.row.variant_label}${
              result.row.match_diff !== undefined &&
              result.row.match_diff !== ""
                ? ` (diff ${result.row.match_diff})`
                : ""
            }`
          : "";
      console.log(
        `[${completed}/${queue.length}] ${entry.base} → ${result.kind}${detail} (${elapsed}s)`,
      );
      if (result.kind === "error") console.log(`    reason: ${result.reason}`);
      if (result.kind === "ambiguous") console.log(`    ${result.reason}`);
    }
  }

  await Promise.all(
    Array.from(
      { length: Math.min(options.concurrency, queue.length) },
      worker,
    ),
  );

  const newRows = results.map((result) => result.row);
  const merged = mergeRows(existing.rows, newRows);
  const ambiguous = results.filter((result) => result.kind === "ambiguous");
  const errors = results.filter((result) => result.kind === "error");
  const ok = results.filter((result) => result.kind === "ok");

  if (!options.dryRun) {
    writeCsv(manifestPath, merged, PHASE1_COLUMNS);
    writeCsv(
      ambiguousPath,
      ambiguous.map(({ row, variants, diffs, localStill }) => ({
        base: row.base,
        entries: row.entries,
        site_page: row.site_page,
        variants: row.variants,
        variant_labels: variants
          .map((variant) =>
            variant.steps.length
              ? variant.label
              : `${variant.label} (no Step images)`,
          )
          .join(" | "),
        diffs: diffs
          .map((item) => `${item.label}: ${item.diff}`)
          .join(" | "),
        step1_urls: variants
          .map((variant) => variant.steps[0] || "(no Step images)")
          .join(" | "),
        local_still: localStill || "",
      })),
      AMBIGUOUS_COLUMNS,
    );
    writeCsv(
      errorsPath,
      errors.map(({ row, reason }) => ({
        base: row.base,
        entries: row.entries,
        site_page: row.site_page,
        reason,
      })),
      ERROR_COLUMNS,
    );
  }

  console.log("\nSummary");
  console.log(`  ok:        ${ok.length}`);
  console.log(`  ambiguous: ${ambiguous.length}`);
  console.log(`  errors:    ${errors.length}`);
  console.log(`  skipped:   ${skipped}`);
  console.log(
    `  manifest:  ${manifestPath} (${merged.length} rows)${options.dryRun ? " [dry-run: not written]" : ""}`,
  );

  if (ambiguous.length) {
    console.log("\nAmbiguous bases (need a choice):");
    for (const item of ambiguous) {
      console.log(
        `  ${item.row.base}: ${item.variants
          .map((variant) =>
            variant.steps.length
              ? variant.label
              : `${variant.label} (no Step images)`,
          )
          .join(" / ")} — ${item.reason}`,
      );
      console.log(`    page: ${item.row.site_page}`);
    }
  }
  if (errors.length) {
    console.log("\nErrors:");
    for (const item of errors) {
      console.log(`  ${item.row.base}: ${item.reason}`);
    }
  }

  process.exitCode = ambiguous.length ? 2 : errors.length ? 1 : 0;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
