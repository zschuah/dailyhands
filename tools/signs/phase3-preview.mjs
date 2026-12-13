#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { downloadBuffer, extFrom } from "./lib/images.mjs";
import { teeConsole } from "./lib/log.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, "../..");
const DEFAULT_SIGN_IMAGES = path.resolve(REPO_ROOT, "..", "sign-images");

const TARGETS = "phase3-targets.json";
const PREVIEW_FOLDER = "phase3-preview";
const MANIFEST = "phase3-preview/manifest.json";

function usage() {
  console.log(`Phase 3 — download preview assets for the review editor

Usage: node tools/signs/phase3-preview.mjs [options]

  --sign-images PATH   sign-images folder (default ../../../sign-images)
  --concurrency N      Parallel downloads (default 4)
  --force              Re-download existing files

Downloads every variant's GIF and Step 1 into <sign-images>/phase3-preview/,
then writes phase3-preview/manifest.json for the editor.`);
}

function parseArgs(argv) {
  const options = {
    signImages: DEFAULT_SIGN_IMAGES,
    concurrency: 4,
    force: false,
  };

  for (let i = 0; i < argv.length; i++) {
    switch (argv[i]) {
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
  const signImages = options.signImages;
  const targetsPath = path.join(signImages, TARGETS);
  const previewDir = path.join(signImages, PREVIEW_FOLDER);
  const manifestPath = path.join(signImages, MANIFEST);

  if (!fs.existsSync(targetsPath)) {
    throw new Error(`targets not found: ${targetsPath} (run signs:phase3:targets)`);
  }

  const { targets } = JSON.parse(fs.readFileSync(targetsPath, "utf8"));
  fs.mkdirSync(previewDir, { recursive: true });
  console.log(
    `Log: ${teeConsole(path.join(signImages, "phase3-preview.log"))}`,
  );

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
  for (const target of targets) {
    if (target.empty || target.error) continue;
    for (const variant of target.variants) {
      const stem = uniqueName(variant.label);
      jobs.push({
        word: target.word,
        param: target.param,
        label: variant.label,
        stem,
        gifUrl: variant.gif,
        stepUrl: variant.steps[0] || "",
      });
    }
  }

  console.log(
    `Phase 3 preview: ${jobs.length} variants from ${targets.filter((t) => !t.empty && !t.error).length} words → ${previewDir}`,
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
    generatedAt: new Date().toISOString(),
    previewFolder: PREVIEW_FOLDER,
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
  console.error(error);
  process.exit(1);
});
