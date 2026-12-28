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
import { WORD_ALIASES } from "./lib/aliases.mjs";
import {
  WORD_URL,
  fetchText,
  parseIndex,
  parseSignPage,
} from "./lib/site.mjs";

const DATA_DIR = path.join(REPO_ROOT, "app", "data");

const REMAINING_WORD_COLUMNS = [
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
  console.log(`Sign bank — coverage check and remaining words

Usage: node tools/check-signs.mjs [options]

  --summary            Print coverage and the next batch; write nothing
  --next               Use the next letter after the frontier
  --letter X           Batch letter (must be the next letter)
  --missing            Start a Missing Word batch (state.missing; default id missing)
  --batch ID           Batch record id (default letter<X>, e.g. letterM2, or missing)
  --index FILE         Use a saved copy of the index page
  --concurrency N      Parallel word-page workers (default 5)
  --dry-run            Print the remaining words without fetching or writing
  --force              Overwrite an existing remaining-words.json
  --sign-images PATH   sign-images folder (default ../sign-images)

Full mode writes <sign-images>/batches/<id>/remaining-words.json and remaining-words.csv.`);
}

function parseArgs(argv) {
  const options = {
    summary: false,
    next: false,
    missing: false,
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
      case "--missing":
        options.missing = true;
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

  if (options.missing && (options.letter || options.next)) {
    throw new Error("--missing cannot be combined with --letter or --next");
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
    wordAliases: WORD_ALIASES,
  });

  const frontierLabel = state.frontierWord
    ? `${state.frontierWord.label} (#${state.frontierIndex + 1} of ${state.words.length})`
    : "(none)";
  const chunkSize = state.nextBatchWords.length;
  const sizeLabel =
    state.nextLetterRemaining > chunkSize
      ? `batch of ${chunkSize} of ${state.nextLetterRemaining} word(s)`
      : `${chunkSize} word(s)`;
  const nextLabel = state.nextLetter
    ? `${letterBatchId(state.nextLetter)} — ${sizeLabel}` +
      (chunkSize
        ? `: ${state.nextBatchWords[0].label} → ${state.nextBatchWords.at(-1).label}`
        : "")
    : "coverage complete";

  console.log(`Index:     ${words.length} links · ${state.words.length} unique words`);
  console.log(`Bank:      ${covered.size} unique link params`);
  console.log(`Frontier:  ${frontierLabel}`);
  console.log(`Missing:   ${state.missing.length} inside the covered range`);
  for (const missingWord of state.missing.slice(0, 20)) {
    console.log(`  missing: ${missingWord.label}`);
  }
  if (state.missing.length > 20) {
    console.log(`  …and ${state.missing.length - 20} more`);
  }
  console.log(`Next:      ${nextLabel}`);
  console.log(
    `Remaining: ${state.remaining.length} word(s)` +
      (state.remaining.length
        ? ` — ${printRemaining(state.remainingByLetter)}`
        : ""),
  );

  if (options.summary) {
    process.exitCode = state.missing.length ? 1 : 0;
    return;
  }

  let letter = null;
  let remainingWords;

  if (options.missing) {
    if (!state.missing.length) {
      console.log("\nNo missing words: nothing to do.");
      return;
    }
    remainingWords = state.missing;
  } else {
    if (state.missing.length) {
      throw new Error(
        `Refusing to start a batch: ${state.missing.length} missing word(s) inside the covered range. Fix them first.`,
      );
    }
    if (!state.nextLetter) {
      console.log("\nNo remaining words: coverage is complete.");
      return;
    }

    letter = (options.next ? state.nextLetter : options.letter || "")
      .toString()
      .toLowerCase();
    if (!letter) {
      throw new Error("pass --letter X or --next (or --missing, or --summary)");
    }
    if (letter !== state.nextLetter) {
      throw new Error(
        `Next letter is still ${letterBatchId(state.nextLetter)} (${state.nextLetterRemaining} word(s)); ` +
          `letter ${letter.toUpperCase()} cannot start yet.`,
      );
    }
    remainingWords = state.nextBatchWords;
  }

  const batchId = options.missing
    ? resolveBatchId({ batch: options.batch || "missing" })
    : resolveBatchId({ batch: options.batch, letter });
  const paths = batchPaths(options.signImages, batchId);
  const remainingWordsPath = path.join(paths.recordsDir, "remaining-words.json");
  const csvPath = path.join(paths.recordsDir, "remaining-words.csv");

  if (options.dryRun) {
    console.log(`\n[dry-run] ${remainingWords.length} remaining word(s) for ${batchId}:`);
    for (const remainingWord of remainingWords) {
      console.log(`  ${remainingWord.label} (${remainingWord.param})`);
    }
    return;
  }

  if (fs.existsSync(remainingWordsPath) && !options.force) {
    throw new Error(
      `batch record already exists: ${remainingWordsPath}\n` +
        `Use --batch ${batchId}2 to continue or re-run, or --force to overwrite.`,
    );
  }

  const isNew = !fs.existsSync(remainingWordsPath);
  fs.mkdirSync(paths.recordsDir, { recursive: true });
  if (isNew) resetScratch(options.signImages);
  if (!options.missing) {
    const split = state.nextLetterRemaining > remainingWords.length;
    console.log(
      `\nBatch:     ${split ? `${remainingWords.length} of ${state.nextLetterRemaining}` : remainingWords.length} ${letter.toUpperCase()} word(s)`,
    );
  }
  console.log(`Log: ${teeConsole(path.join(paths.recordsDir, "check.log"))}`);

  const results = new Array(remainingWords.length);
  let next = 0;
  let done = 0;
  const startedAt = Date.now();

  async function worker() {
    while (true) {
      const index = next++;
      if (index >= remainingWords.length) return;
      const word = remainingWords[index];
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
        console.log(`[${++done}/${remainingWords.length}] ${word.label}: ${status}`);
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
        console.log(`[${done}/${remainingWords.length}] ${word.label}: ERROR ${error.message}`);
      }
    }
  }

  await Promise.all(
    Array.from(
      { length: Math.min(options.concurrency, remainingWords.length) },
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
    letter: letter ? letter.toUpperCase() : null,
    missingWords: options.missing || undefined,
    wordAliases: [...WORD_ALIASES],
    remainingWords: results,
  };
  fs.writeFileSync(remainingWordsPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");

  writeCsv(
    csvPath,
    results.map((remainingWord) => ({
      word: remainingWord.word,
      param: remainingWord.param,
      link: remainingWord.link,
      variant_count: remainingWord.variants.length,
      variant_labels: remainingWord.variants.map((variant) => variant.label).join(" | "),
      gif_urls: remainingWord.variants.map((variant) => variant.gif).join(" | "),
      step1_urls: remainingWord.variants
        .map((variant) => variant.steps[0] || "")
        .join(" | "),
      status: remainingWord.error ? "error" : remainingWord.empty ? "empty" : "ok",
      error: remainingWord.error || "",
    })),
    REMAINING_WORD_COLUMNS,
  );

  const addable = results.filter((remainingWord) => !remainingWord.empty && !remainingWord.error);
  const empty = results.filter((remainingWord) => remainingWord.empty);
  const errors = results.filter((remainingWord) => remainingWord.error);
  const variants = addable.reduce(
    (total, remainingWord) => total + remainingWord.variants.length,
    0,
  );
  const multi = addable.filter((remainingWord) => remainingWord.variants.length > 1);

  console.log("\nSummary");
  console.log(`  batch:     ${batchId}`);
  console.log(`  remaining words: ${results.length}`);
  console.log(`  addable:   ${addable.length}`);
  console.log(`  empty:     ${empty.length}${empty.length ? ` (${empty.map((t) => t.word).join(", ")})` : ""}`);
  console.log(`  errors:    ${errors.length}`);
  console.log(`  variants:  ${variants}`);
  console.log(`  multi:     ${multi.length}`);
  console.log(`  json:      ${remainingWordsPath}`);
  console.log(`  csv:       ${csvPath}`);
  const elapsed = ((Date.now() - startedAt) / 1000).toFixed(0);
  console.log(`\nDone in ${elapsed}s.`);

  process.exitCode = errors.length ? 1 : 0;
}

main().catch((error) => {
  console.error(`Error: ${error.message}`);
  process.exit(1);
});
