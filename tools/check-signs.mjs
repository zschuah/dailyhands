#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

import {
  DEFAULT_SIGN_IMAGES,
  REPO_ROOT,
  batchPaths,
  resetScratch,
  resolveBatchId,
} from "./lib/batch.mjs";
import {
  computeFrontier,
  fetchIndex,
  letterBatchId,
  storedParams,
} from "./lib/frontier.mjs";
import { teeConsole } from "./lib/log.mjs";
import { writeCsv } from "./lib/manifest.mjs";
import {
  SITE_WORD_ALIASES,
} from "./lib/aliases.mjs";
import {
  WORD_URL,
  fetchText,
  parseIndex,
  parseSignPage,
} from "./lib/site.mjs";

const DATA_DIR = path.join(REPO_ROOT, "app", "data");

const TARGET_COLUMNS = [
  "word",
  "param",
  "link",
  "variant_count",
  "variant_labels",
  "gif_urls",
  "step1_urls",
  "status",
  "error",
];

function usage() {
  console.log(`Sign bank — coverage check and batch targets

Usage: node tools/check-signs.mjs [options]

  --summary            Print coverage and the next batch; write nothing
  --next               Use the frontier letter as the batch letter
  --letter X           Batch letter (must be the frontier letter)
  --batch ID           Batch record id (default letter<X>, e.g. letterM2)
  --index FILE         Use a saved copy of the index page
  --concurrency N      Parallel word-page workers (default 5)
  --dry-run            Print the target words without fetching or writing
  --force              Overwrite an existing targets.json
  --sign-images PATH   sign-images folder (default ../sign-images)

Full mode writes <sign-images>/batches/<id>/targets.json and targets.csv.`);
}

function parseArgs(argv) {
  const options = {
    summary: false,
    next: false,
    letter: null,
    batch: null,
    indexPath: null,
    concurrency: 5,
    dryRun: false,
    force: false,
    signImages: DEFAULT_SIGN_IMAGES,
  };

  for (let i = 0; i < argv.length; i++) {
    switch (argv[i]) {
      case "--summary":
        options.summary = true;
        break;
      case "--next":
        options.next = true;
        break;
      case "--letter":
        options.letter = argv[++i];
        break;
      case "--batch":
        options.batch = argv[++i];
        break;
      case "--index":
        options.indexPath = path.resolve(argv[++i]);
        break;
      case "--concurrency":
        options.concurrency = Math.max(1, Number(argv[++i]));
        break;
      case "--dry-run":
        options.dryRun = true;
        break;
      case "--force":
        options.force = true;
        break;
      case "--sign-images":
        options.signImages = path.resolve(argv[++i]);
        break;
      case "--help":
      case "-h":
        usage();
        process.exit(0);
        break;
      default:
        throw new Error(`unknown argument: ${argv[i]}`);
    }
  }

  return options;
}

function printRemaining(remainingByLetter) {
  const entries = Object.entries(remainingByLetter).sort(([a], [b]) =>
    a.localeCompare(b),
  );
  return entries.map(([letter, count]) => `${letter}:${count}`).join(", ");
}

async function main() {
  const options = parseArgs(process.argv.slice(2));

  const indexHtml = await fetchIndex({ indexPath: options.indexPath });
  const words = parseIndex(indexHtml);
  const covered = storedParams(DATA_DIR);
  const state = computeFrontier({
    words,
    covered,
    aliases: SITE_WORD_ALIASES,
  });

  const frontierLabel = state.frontierWord
    ? `${state.frontierWord.label} (#${state.frontierIndex + 1} of ${state.words.length})`
    : "(none)";
  const nextLabel = state.nextLetter
    ? `${letterBatchId(state.nextLetter)} — ${state.nextBatchWords.length} word(s)` +
      (state.nextBatchWords.length
        ? `: ${state.nextBatchWords[0].label} → ${state.nextBatchWords.at(-1).label}`
        : "")
    : "coverage complete";

  console.log(`Index:     ${words.length} links · ${state.words.length} unique words`);
  console.log(`Bank:      ${covered.size} unique link params`);
  console.log(`Frontier:  ${frontierLabel}`);
  console.log(`Gaps:      ${state.gaps.length} inside the covered range`);
  for (const gap of state.gaps.slice(0, 20)) {
    console.log(`  gap: ${gap.label}`);
  }
  if (state.gaps.length > 20) {
    console.log(`  …and ${state.gaps.length - 20} more`);
  }
  console.log(`Next:      ${nextLabel}`);
  console.log(
    `Remaining: ${state.missing.length} word(s)` +
      (state.missing.length
        ? ` — ${printRemaining(state.remainingByLetter)}`
        : ""),
  );

  if (options.summary) {
    process.exitCode = state.gaps.length ? 1 : 0;
    return;
  }

  if (state.gaps.length) {
    throw new Error(
      `Refusing to start a batch: ${state.gaps.length} gap(s) inside the covered range. Fix the gaps first.`,
    );
  }
  if (!state.nextLetter) {
    console.log("\nNo missing signs: coverage is complete.");
    return;
  }

  const letter = (options.next ? state.nextLetter : options.letter || "")
    .toString()
    .toLowerCase();
  if (!letter) {
    throw new Error("pass --letter X or --next (or --summary)");
  }
  if (letter !== state.nextLetter) {
    throw new Error(
      `Frontier is still ${letterBatchId(state.nextLetter)} (${state.nextBatchWords.length} word(s)); ` +
        `letter ${letter.toUpperCase()} cannot start yet.`,
    );
  }

  const batchId = resolveBatchId({ batch: options.batch, letter });
  const paths = batchPaths(options.signImages, batchId);
  const targetsPath = path.join(paths.recordsDir, "targets.json");
  const csvPath = path.join(paths.recordsDir, "targets.csv");

  if (fs.existsSync(targetsPath) && !options.force) {
    throw new Error(
      `batch record already exists: ${targetsPath}\n` +
        `Use --batch ${batchId}2 for a re-run, or --force to overwrite.`,
    );
  }

  const targets = state.nextBatchWords;
  if (options.dryRun) {
    console.log(`\n[dry-run] ${targets.length} target(s) for ${batchId}:`);
    for (const target of targets) {
      console.log(`  ${target.label} (${target.param})`);
    }
    return;
  }

  const isNew = !fs.existsSync(targetsPath);
  fs.mkdirSync(paths.recordsDir, { recursive: true });
  if (isNew) resetScratch(options.signImages);
  console.log(`\nLog: ${teeConsole(path.join(paths.recordsDir, "check.log"))}`);

  const results = new Array(targets.length);
  let next = 0;
  let done = 0;
  const startedAt = Date.now();

  async function worker() {
    while (true) {
      const index = next++;
      if (index >= targets.length) return;
      const word = targets[index];
      const link = `${WORD_URL}${encodeURIComponent(word.param)}`;

      try {
        const html = await fetchText(link, { timeout: 60_000, retries: 4 });
        const page = parseSignPage(html);
        results[index] = {
          word: word.label,
          param: word.param,
          link,
          empty: page.empty,
          variants: page.variants.map((variant) => ({
            label: variant.label,
            gif: variant.gif,
            steps: variant.steps,
          })),
        };
        const status = page.empty
          ? "EMPTY"
          : `${page.variants.length} variant(s)`;
        console.log(`[${++done}/${targets.length}] ${word.label}: ${status}`);
      } catch (error) {
        results[index] = {
          word: word.label,
          param: word.param,
          link,
          error: error.message,
          empty: false,
          variants: [],
        };
        done++;
        console.log(`[${done}/${targets.length}] ${word.label}: ERROR ${error.message}`);
      }
    }
  }

  await Promise.all(
    Array.from(
      { length: Math.min(options.concurrency, targets.length) },
      worker,
    ),
  );

  const payload = {
    batch: batchId,
    generatedAt: new Date().toISOString(),
    indexUrl: options.indexPath ? path.basename(options.indexPath) : undefined,
    frontier: {
      word: state.frontierWord?.label || null,
      index: state.frontierIndex + 1,
      totalWords: state.words.length,
    },
    letter: letter.toUpperCase(),
    aliases: [...SITE_WORD_ALIASES],
    targets: results,
  };
  fs.writeFileSync(targetsPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");

  writeCsv(
    csvPath,
    results.map((target) => ({
      word: target.word,
      param: target.param,
      link: target.link,
      variant_count: target.variants.length,
      variant_labels: target.variants.map((variant) => variant.label).join(" | "),
      gif_urls: target.variants.map((variant) => variant.gif).join(" | "),
      step1_urls: target.variants
        .map((variant) => variant.steps[0] || "")
        .join(" | "),
      status: target.error ? "error" : target.empty ? "empty" : "ok",
      error: target.error || "",
    })),
    TARGET_COLUMNS,
  );

  const addable = results.filter((target) => !target.empty && !target.error);
  const empty = results.filter((target) => target.empty);
  const errors = results.filter((target) => target.error);
  const variants = addable.reduce(
    (total, target) => total + target.variants.length,
    0,
  );
  const multi = addable.filter((target) => target.variants.length > 1);

  console.log("\nSummary");
  console.log(`  batch:     ${batchId}`);
  console.log(`  targets:   ${results.length}`);
  console.log(`  addable:   ${addable.length}`);
  console.log(`  empty:     ${empty.length}${empty.length ? ` (${empty.map((t) => t.word).join(", ")})` : ""}`);
  console.log(`  errors:    ${errors.length}`);
  console.log(`  variants:  ${variants}`);
  console.log(`  multi:     ${multi.length}`);
  console.log(`  json:      ${targetsPath}`);
  console.log(`  csv:       ${csvPath}`);
  const elapsed = ((Date.now() - startedAt) / 1000).toFixed(0);
  console.log(`\nDone in ${elapsed}s.`);

  process.exitCode = errors.length ? 1 : 0;
}

main().catch((error) => {
  console.error(`Error: ${error.message}`);
  process.exit(1);
});
