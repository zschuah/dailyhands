#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

import {
  DEFAULT_SIGN_IMAGES,
  batchPaths,
  claimScratch,
  relativeUrl,
  resolveBatchId,
} from "./lib/batch.mjs";
import { downloadBuffer, extFrom } from "./lib/images.mjs";
import { teeConsole } from "./lib/log.mjs";

function usage() {
  console.log(`Sign bank — download preview assets for the review editor

Usage: node tools/preview-signs.mjs [options]

  --letter X           Batch letter (shorthand for --batch letterX)
  --batch ID           Batch record id (default from --letter)
  --sign-images PATH   sign-images folder (default ../sign-images)
  --concurrency N      Parallel downloads (default 4)
  --force              Re-download existing files

Downloads every variant's GIF and Step 1 into <sign-images>/batches-preview/,
then writes <sign-images>/batches/<id>/preview-manifest.json.`);
}

function parseArgs(argv) {
  const options = {
    batch: null,
    letter: null,
    signImages: DEFAULT_SIGN_IMAGES,
    concurrency: 4,
    force: false,
  };

  for (let i = 0; i < argv.length; i++) {
    switch (argv[i]) {
      case "--batch":
        options.batch = argv[++i];
        break;
      case "--letter":
        options.letter = argv[++i];
        break;
      case "--sign-images":
        options.signImages = path.resolve(argv[++i]);
        break;
      case "--concurrency":
        options.concurrency = Math.max(1, Number(argv[++i]));
        break;
      case "--force":
        options.force = true;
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

const sanitise = (label) =>
  label
    .replace(/[^A-Za-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toUpperCase();

const STILL_EXTS = ["jpg", "jpeg", "png", "webp", "gif"];

const isUsable = (file, force) =>
  !force && fs.existsSync(file) && fs.statSync(file).size > 0;

function findStill(directory, stem) {
  for (const ext of STILL_EXTS) {
    const file = path.join(directory, `${stem}_1.${ext}`);
    if (fs.existsSync(file)) return file;
  }
  return null;
}

function formatBytes(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const batchId = resolveBatchId(options);
  if (!batchId) {
    throw new Error("pass --letter X or --batch ID");
  }

  const paths = batchPaths(options.signImages, batchId);
  const remainingWordsPath = path.join(paths.recordsDir, "remaining-words.json");
  const manifestPath = path.join(paths.recordsDir, "preview-manifest.json");

  if (!fs.existsSync(remainingWordsPath)) {
    throw new Error(`remaining words not found: ${remainingWordsPath} (run signs:check first)`);
  }

  const payload = JSON.parse(fs.readFileSync(remainingWordsPath, "utf8"));
  if (payload.batch && payload.batch !== batchId) {
    throw new Error(
      `remaining words belong to ${payload.batch}, not ${batchId}`,
    );
  }
  const remainingWords = payload.remainingWords;

  fs.mkdirSync(paths.recordsDir, { recursive: true });
  const previewDir = claimScratch(options.signImages, "preview", batchId);
  console.log(`Log: ${teeConsole(path.join(paths.recordsDir, "preview.log"))}`);

  const used = new Set();
  const uniqueName = (label) => {
    const base = sanitise(label);
    let name = base;
    let index = 2;
    while (used.has(name)) name = `${base}_${index++}`;
    used.add(name);
    return name;
  };

  const jobs = [];
  for (const remainingWord of remainingWords) {
    if (remainingWord.empty || remainingWord.error) continue;
    for (const variant of remainingWord.variants) {
      const stem = uniqueName(variant.label);
      jobs.push({
        word: remainingWord.word,
        param: remainingWord.param,
        label: variant.label,
        stem,
        gifUrl: variant.gif,
        stepUrl: variant.steps[0] || "",
      });
    }
  }

  console.log(
    `Preview ${batchId}: ${jobs.length} variants from ${remainingWords.filter((t) => !t.empty && !t.error).length} words → ${previewDir}`,
  );

  const results = new Array(jobs.length);
  let next = 0;
  let done = 0;
  let bytes = 0;
  const startedAt = Date.now();

  async function worker() {
    while (true) {
      const index = next++;
      if (index >= jobs.length) return;
      const job = jobs[index];
      const gifFile = `${job.stem}.gif`;
      const gifPath = path.join(previewDir, gifFile);

      try {
        let gifBytes;
        if (isUsable(gifPath, options.force)) {
          gifBytes = fs.statSync(gifPath).size;
        } else {
          const gif = await downloadBuffer(job.gifUrl);
          fs.writeFileSync(gifPath, gif.buffer);
          gifBytes = gif.buffer.length;
        }

        let stillFile = "";
        let stillExt = "";
        let stillBytes = 0;
        const existingStill = findStill(previewDir, job.stem);
        if (existingStill && !options.force) {
          stillFile = path.basename(existingStill);
          stillExt = path.extname(existingStill).slice(1);
          stillBytes = fs.statSync(existingStill).size;
        } else if (job.stepUrl) {
          const probe = await downloadBuffer(job.stepUrl);
          stillExt = extFrom(probe.contentType, job.stepUrl);
          stillFile = `${job.stem}_1.${stillExt}`;
          const stillPath = path.join(previewDir, stillFile);
          fs.writeFileSync(stillPath, probe.buffer);
          stillBytes = probe.buffer.length;
        }

        results[index] = {
          word: job.word,
          param: job.param,
          label: job.label,
          gifFile,
          gifBytes,
          stillFile,
          stillExt,
          stillBytes,
        };
        bytes += gifBytes + stillBytes;
        done++;
        console.log(
          `[${done}/${jobs.length}] ${job.label}: ${formatBytes(gifBytes)} + ${stillFile || "no Step 1"}`,
        );
      } catch (error) {
        results[index] = {
          word: job.word,
          param: job.param,
          label: job.label,
          gifFile,
          error: error.message,
        };
        done++;
        console.log(`[${done}/${jobs.length}] ${job.label}: ERROR ${error.message}`);
      }
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(options.concurrency, jobs.length) }, worker),
  );

  const manifest = {
    batch: batchId,
    generatedAt: new Date().toISOString(),
    previewFolder: relativeUrl(paths.recordsDir, previewDir),
    variants: Object.fromEntries(
      results.filter(Boolean).map((result) => [result.label, result]),
    ),
  };
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");

  const errors = results.filter((result) => result?.error);
  const downloaded = results.filter((result) => !result?.error);
  console.log("\nSummary");
  console.log(`  variants:  ${downloaded.length}/${jobs.length}`);
  console.log(`  errors:    ${errors.length}`);
  console.log(`  bytes:     ${formatBytes(bytes)}`);
  console.log(`  manifest:  ${manifestPath}`);
  if (errors.length) {
    for (const error of errors) console.log(`  ${error.label}: ${error.error}`);
  }
  const elapsed = ((Date.now() - startedAt) / 1000).toFixed(0);
  console.log(`\nDone in ${elapsed}s.`);

  process.exitCode = errors.length ? 1 : 0;
}

main().catch((error) => {
  console.error(`Error: ${error.message}`);
  process.exit(1);
});
