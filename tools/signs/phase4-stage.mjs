#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { readCsv } from "./lib/manifest.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, "../..");
const DEFAULT_SIGN_IMAGES = path.resolve(REPO_ROOT, "..", "sign-images");

const UPLOAD_FOLDER = "phase4-upload";
const PREVIEW_FOLDER = "phase3-preview";
const PREVIEW_MANIFEST = "phase3-preview/manifest.json";
const OPTIMISED_FOLDER = "optimised";
const SOURCE_FOLDER = "261213_movie";
const PLACEHOLDER_FOLDER = "260705_meeting";

function usage() {
  console.log(`Phase 4 — stage the new files into the local folders

Usage: node tools/signs/phase4-stage.mjs [options]

  --sign-images PATH   sign-images folder (default ../../../sign-images)
  --dry-run            Report what would be copied without writing

Copies:
  phase4-upload/*        → optimised/
  chosen source GIFs     → 261213_movie/<base>.gif
  chosen Step 1 stills   → 261213_movie/<base>_1.<ext>
  not_found.*            → 261213_movie/
`);
}

function parseArgs(argv) {
  const options = { signImages: DEFAULT_SIGN_IMAGES, dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--sign-images") options.signImages = path.resolve(argv[++i]);
    else if (argv[i] === "--dry-run") options.dryRun = true;
    else if (argv[i] === "--help" || argv[i] === "-h") {
      usage();
      process.exit(0);
    } else throw new Error(`unknown argument: ${argv[i]}`);
  }
  return options;
}

const formatBytes = (bytes) =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(2)} MB`
    : `${(bytes / 1024).toFixed(1)} KB`;

function copy(source, destination, dryRun) {
  if (!fs.existsSync(source)) throw new Error(`missing source: ${source}`);
  const bytes = fs.statSync(source).size;
  if (!dryRun) {
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(source, destination);
  }
  return bytes;
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const signImages = options.signImages;
  const uploadDir = path.join(signImages, UPLOAD_FOLDER);
  const previewDir = path.join(signImages, PREVIEW_FOLDER);
  const optimisedDir = path.join(signImages, OPTIMISED_FOLDER);
  const sourceDir = path.join(signImages, SOURCE_FOLDER);
  const placeholderDir = path.join(signImages, PLACEHOLDER_FOLDER);
  const manifestPath = path.join(signImages, "phase4-manifest.csv");
  const manifest = JSON.parse(
    fs.readFileSync(path.join(signImages, PREVIEW_MANIFEST), "utf8"),
  );

  for (const dir of [uploadDir, previewDir, optimisedDir, sourceDir]) {
    if (!fs.existsSync(dir)) throw new Error(`missing folder: ${dir}`);
  }

  console.log(
    `${options.dryRun ? "[dry-run] " : ""}Staging ${UPLOAD_FOLDER} → ${OPTIMISED_FOLDER} and sources → ${SOURCE_FOLDER}`,
  );

  // 1. Upload set → optimised (merge, never delete existing files).
  const uploadFiles = fs
    .readdirSync(uploadDir)
    .filter((file) => fs.statSync(path.join(uploadDir, file)).isFile());
  let uploadBytes = 0;
  for (const file of uploadFiles) {
    uploadBytes += copy(
      path.join(uploadDir, file),
      path.join(optimisedDir, file),
      options.dryRun,
    );
  }
  console.log(
    `  optimised: +${uploadFiles.length} files, ${formatBytes(uploadBytes)}`,
  );

  // 2. Chosen source GIF + Step 1 → 261213_movie, named by base.
  const { rows } = readCsv(manifestPath);
  const own = rows.filter((row) => row.kind === "own");
  let sourceBytes = 0;
  for (const row of own) {
    const preview = manifest.variants[row.variant];
    if (!preview) {
      throw new Error(`${row.name}: variant ${row.variant} not in preview manifest`);
    }
    sourceBytes += copy(
      path.join(previewDir, preview.gifFile),
      path.join(sourceDir, `${row.base}.gif`),
      options.dryRun,
    );
    sourceBytes += copy(
      path.join(previewDir, preview.stillFile),
      path.join(sourceDir, row.still_file),
      options.dryRun,
    );
  }
  console.log(
    `  ${SOURCE_FOLDER}: +${own.length * 2} files (${own.length} GIF + ${own.length} stills), ${formatBytes(sourceBytes)}`,
  );

  // 3. Placeholder sources → 261213_movie.
  let placeholderBytes = 0;
  for (const file of ["not_found.gif", "not_found_1.png"]) {
    placeholderBytes += copy(
      path.join(placeholderDir, file),
      path.join(sourceDir, file),
      options.dryRun,
    );
  }
  console.log(
    `  ${SOURCE_FOLDER}: +2 placeholder files, ${formatBytes(placeholderBytes)}`,
  );

  if (!options.dryRun) {
    const count = (dir) =>
      fs.readdirSync(dir).filter((file) => fs.statSync(path.join(dir, file)).isFile())
        .length;
    const empty = (dir) =>
      fs
        .readdirSync(dir)
        .filter(
          (file) =>
            fs.statSync(path.join(dir, file)).isFile() &&
            fs.statSync(path.join(dir, file)).size === 0,
        ).length;
    console.log("\nFolders now:");
    console.log(`  ${OPTIMISED_FOLDER}: ${count(optimisedDir)} files (${empty(optimisedDir)} empty)`);
    console.log(`  ${SOURCE_FOLDER}: ${count(sourceDir)} files (${empty(sourceDir)} empty)`);
  }
}

main();
