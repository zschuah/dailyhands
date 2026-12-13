#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

import { loadEntries } from "./lib/data.mjs";
import { teeConsole } from "./lib/log.mjs";
import { writeCsv } from "./lib/manifest.mjs";
import { resolveEntries } from "./lib/phase4.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, "../..");
const DATA_DIR = path.join(REPO_ROOT, "app", "data");
const DEFAULT_SIGN_IMAGES = path.resolve(REPO_ROOT, "..", "sign-images");

const INPUT = "phase3-insertions.json";
const PREVIEW_FOLDER = "phase3-preview";
const PREVIEW_MANIFEST = "phase3-preview/manifest.json";
const OUT_FOLDER = "phase4-upload";
const OVER_BUDGET_BYTES = 500 * 1024;

const COLUMNS = [
  "name",
  "id",
  "kind",
  "base",
  "link",
  "tags",
  "variant",
  "gif_file",
  "still_file",
  "format_static",
  "format_animated",
  "gif_bytes",
  "still_bytes",
  "output_format",
  "output_bytes",
  "ratio",
  "quality",
  "width",
  "src_pages",
  "out_pages",
  "src_duration_ms",
  "out_duration_ms",
  "loop",
  "status",
  "flags",
  "alias_of",
];

const FLAG_COLUMNS = [
  "name",
  "base",
  "kind",
  "status",
  "flags",
  "gif_bytes",
  "output_bytes",
  "ratio",
  "quality",
  "width",
  "src_pages",
  "out_pages",
];

function usage() {
  console.log(`Phase 4 — build the upload set from phase3-insertions.json

Usage: node tools/signs/phase4-build.mjs [options]

  --sign-images PATH   sign-images folder (default ../../../sign-images)
  --quality N          WebP quality (default 80)
  --overrides FILE     Per-base overrides JSON
                       (default <sign-images>/phase4-overrides.json)
  --clean              Empty phase4-upload before building
  --force              Re-encode even when an output already exists

Writes phase4-upload/, phase4-manifest.csv, phase4-flags.csv, phase4-run.log.`);
}

function parseArgs(argv) {
  const options = {
    signImages: DEFAULT_SIGN_IMAGES,
    quality: 80,
    overridesPath: null,
    clean: false,
    force: false,
  };
  for (let i = 0; i < argv.length; i++) {
    switch (argv[i]) {
      case "--sign-images":
        options.signImages = path.resolve(argv[++i]);
        break;
      case "--quality":
        options.quality = Number(argv[++i]);
        break;
      case "--overrides":
        options.overridesPath = path.resolve(argv[++i]);
        break;
      case "--clean":
        options.clean = true;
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
  if (!Number.isFinite(options.quality)) options.quality = 80;
  return options;
}

const sumDelays = (delays) =>
  Array.isArray(delays)
    ? delays.reduce((total, delay) => total + delay, 0)
    : Number(delays || 0);

const effectiveDelays = (delays) =>
  Array.isArray(delays)
    ? delays.reduce((total, delay) => total + (delay < 20 ? 100 : delay), 0)
    : Number(delays || 0);

function formatBytes(bytes) {
  if (!bytes) return "-";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

async function writeWebp(source, destination, { width, quality, loop }) {
  let pipeline = sharp(source, { animated: true });
  if (width) {
    pipeline = pipeline.resize({ width, withoutEnlargement: true });
  }
  await pipeline.webp({ quality, effort: 4, loop }).toFile(destination);
  const meta = await sharp(destination, { animated: true }).metadata();
  return { bytes: fs.statSync(destination).size, meta };
}

async function buildOwn(entry, context) {
  const { previewDir, outDir, quality, overrides, force } = context;
  const gifPath = path.join(previewDir, entry.gifFile);
  const stillSource = path.join(previewDir, entry.stillFile);
  const stillName = `${entry.base}_1.${entry.stillExt}`;
  const stillPath = path.join(outDir, stillName);
  const outPath = path.join(outDir, `${entry.base}.webp`);
  const startedAt = Date.now();

  fs.copyFileSync(stillSource, stillPath);
  fs.rmSync(path.join(outDir, `${entry.base}.gif`), { force: true });

  const gifBytes = fs.statSync(gifPath).size;
  const stillBytes = fs.statSync(stillPath).size;
  const srcMeta = await sharp(gifPath, { animated: true }).metadata();
  const override = overrides[entry.base] || {};
  const webpQuality = Number(override.quality ?? quality);
  const overrideWidth = override.width ? Number(override.width) : null;

  let reused = false;
  if (!force && fs.existsSync(outPath) && fs.statSync(outPath).size > 0) {
    reused = true;
  } else {
    const first = await writeWebp(gifPath, outPath, {
      width: overrideWidth,
      quality: webpQuality,
      loop: srcMeta.loop ?? 0,
    });

    if (!overrideWidth && first.bytes >= gifBytes && (srcMeta.width ?? 0) > 720) {
      const retryPath = path.join(outDir, `${entry.base}.w720.webp`);
      const retry = await writeWebp(gifPath, retryPath, {
        width: 720,
        quality: webpQuality,
        loop: srcMeta.loop ?? 0,
      });
      if (retry.bytes < first.bytes) {
        fs.rmSync(outPath);
        fs.renameSync(retryPath, outPath);
      } else {
        fs.rmSync(retryPath);
      }
    }
  }

  const outMeta = await sharp(outPath, { animated: true }).metadata();
  const outBytes = fs.statSync(outPath).size;
  const srcPages = srcMeta.pages ?? 1;
  const outPages = outMeta.pages ?? 1;
  const srcDuration = effectiveDelays(srcMeta.delay);
  const outDuration = sumDelays(outMeta.delay);
  const srcLoop = srcMeta.loop ?? 0;
  const outLoop = outMeta.loop ?? 0;

  const flags = [];
  if (outBytes > OVER_BUDGET_BYTES) flags.push("over_budget");
  if (srcPages !== outPages) flags.push("timing_mismatch");
  const tolerance = Math.max(100, srcDuration * 0.05);
  if (Math.abs(outDuration - srcDuration) > tolerance) {
    flags.push("timing_mismatch");
  }
  if (outBytes >= gifBytes) flags.push("webp_not_smaller");
  if (srcLoop !== outLoop) flags.push("loop_mismatch");
  const uniqueFlags = [...new Set(flags)];

  return {
    row: {
      name: entry.name,
      id: entry.id,
      kind: entry.kind,
      base: entry.base,
      link: entry.link,
      tags: (entry.tags || []).join("|"),
      variant: entry.variant,
      gif_file: entry.gifFile,
      still_file: stillName,
      format_static: entry.formatStatic,
      format_animated: entry.formatAnimated,
      gif_bytes: gifBytes,
      still_bytes: stillBytes,
      output_format: "webp",
      output_bytes: outBytes,
      ratio: +(outBytes / gifBytes).toFixed(3),
      quality: webpQuality,
      width: outMeta.width ?? "",
      src_pages: srcPages,
      out_pages: outPages,
      src_duration_ms: srcDuration,
      out_duration_ms: outDuration,
      loop: outLoop,
      status: uniqueFlags.length ? "flagged" : "ok",
      flags: uniqueFlags.join("; "),
      alias_of: "",
    },
    outBytes,
    flags: uniqueFlags,
    reused,
    ms: Date.now() - startedAt,
  };
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const signImages = options.signImages;
  const jsonPath = path.join(signImages, INPUT);
  const manifestPath = path.join(signImages, PREVIEW_MANIFEST);
  const outDir = path.join(signImages, OUT_FOLDER);
  const logPath = path.join(signImages, "phase4-run.log");
  const manifestCsv = path.join(signImages, "phase4-manifest.csv");
  const flagsCsv = path.join(signImages, "phase4-flags.csv");

  for (const file of [jsonPath, manifestPath]) {
    if (!fs.existsSync(file)) throw new Error(`missing ${file}`);
  }

  console.log(`Log: ${teeConsole(logPath)}`);

  const { cards } = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  const preview = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const dataEntries = loadEntries(DATA_DIR);
  const { entries, problems } = resolveEntries({
    cards,
    previewVariants: preview.variants,
    dataEntries,
    signImages,
  });

  if (problems.length) {
    console.error(`Cannot build — ${problems.length} problem(s):`);
    for (const problem of problems) console.error(`  ${problem}`);
    process.exitCode = 1;
    return;
  }

  const overridesFile =
    options.overridesPath ||
    path.join(signImages, "phase4-overrides.json");
  const overrides = fs.existsSync(overridesFile)
    ? JSON.parse(fs.readFileSync(overridesFile, "utf8"))
    : {};

  if (options.clean) fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  const own = entries.filter((entry) => entry.kind === "own");
  const placeholder = entries.filter((entry) => entry.kind === "placeholder");
  const aliases = entries.filter((entry) => entry.kind === "alias");

  console.log(
    `Phase 4 build: ${own.length} own entries, ${aliases.length} aliases, ${placeholder.length} placeholder · q${options.quality}${Object.keys(overrides).length ? ` · ${Object.keys(overrides).length} override(s)` : ""}`,
  );

  const previewDir = path.join(signImages, PREVIEW_FOLDER);
  const context = {
    previewDir,
    outDir,
    quality: options.quality,
    overrides,
    force: options.force,
  };

  const rows = [];
  let totalGif = 0;
  let totalOutput = 0;
  let index = 0;

  for (const entry of own) {
    index++;
    try {
      const result = await buildOwn(entry, context);
      rows.push(result.row);
      totalGif += Number(result.row.gif_bytes) || 0;
      totalOutput += Number(result.row.output_bytes) || 0;
      const flags = result.row.flags ? ` [${result.row.flags}]` : "";
      console.log(
        `[${index}/${own.length}] ${entry.base} → ${formatBytes(result.row.output_bytes)} (${result.row.ratio})${result.reused ? " reused" : ""}${flags}`,
      );
    } catch (error) {
      rows.push({
        name: entry.name,
        id: entry.id,
        kind: entry.kind,
        base: entry.base,
        link: entry.link,
        tags: (entry.tags || []).join("|"),
        variant: entry.variant,
        format_static: entry.formatStatic,
        format_animated: entry.formatAnimated,
        status: "error",
        flags: `error: ${error.message}`,
      });
      console.log(`[${index}/${own.length}] ${entry.base} → ERROR ${error.message}`);
    }
  }

  for (const entry of placeholder) {
    const gifSource = path.join(signImages, "260705_meeting", "not_found.gif");
    const stillSource = path.join(signImages, "260705_meeting", "not_found_1.png");
    fs.copyFileSync(gifSource, path.join(outDir, "not_found.gif"));
    fs.copyFileSync(stillSource, path.join(outDir, "not_found_1.png"));
    rows.push({
      name: entry.name,
      id: entry.id,
      kind: "placeholder",
      base: "not_found",
      link: entry.link,
      tags: (entry.tags || []).join("|"),
      variant: "",
      gif_file: "not_found.gif",
      still_file: "not_found_1.png",
      format_static: "png",
      format_animated: "gif",
      gif_bytes: fs.statSync(gifSource).size,
      still_bytes: fs.statSync(stillSource).size,
      output_format: "gif",
      output_bytes: fs.statSync(gifSource).size,
      status: "placeholder",
      alias_of: "",
    });
    console.log(`  placeholder: ${entry.name} → not_found.gif + not_found_1.png`);
  }

  for (const entry of aliases) {
    rows.push({
      name: entry.name,
      id: entry.id,
      kind: "alias",
      base: entry.base,
      link: entry.link,
      tags: (entry.tags || []).join("|"),
      variant: entry.variant || "",
      format_static: entry.formatStatic,
      format_animated: entry.formatAnimated,
      status: "alias",
      alias_of: entry.aliasOf,
    });
    console.log(`  alias: ${entry.name} → ${entry.base} (${entry.aliasOf})`);
  }

  writeCsv(manifestCsv, rows, COLUMNS);
  const flagged = rows.filter(
    (row) => row.status === "flagged" || row.status === "error",
  );
  writeCsv(flagsCsv, flagged, FLAG_COLUMNS);

  const files = fs.readdirSync(outDir);
  const empty = files.filter(
    (file) => fs.statSync(path.join(outDir, file)).size === 0,
  );
  const errors = rows.filter((row) => row.status === "error").length;

  console.log("\nSummary");
  console.log(`  entries:   ${entries.length} (${own.length} own, ${aliases.length} alias, ${placeholder.length} placeholder)`);
  console.log(`  files:     ${files.length}`);
  console.log(`  empty:     ${empty.length}`);
  console.log(`  errors:    ${errors}`);
  console.log(`  flagged:   ${flagged.length}`);
  console.log(`  gif total: ${formatBytes(totalGif)} → ${formatBytes(totalOutput)}`);
  console.log(`  manifest:  ${manifestCsv}`);
  console.log(`  flags:     ${flagsCsv}`);

  const largest = rows
    .filter((row) => row.kind === "own" && Number(row.output_bytes) > 0)
    .sort((a, b) => Number(b.output_bytes) - Number(a.output_bytes))
    .slice(0, 10);
  console.log("\nLargest outputs:");
  for (const row of largest) {
    console.log(
      `  ${row.base}: ${formatBytes(Number(row.output_bytes))} (ratio ${row.ratio})${row.flags ? ` [${row.flags}]` : ""}`,
    );
  }

  process.exitCode = errors ? 1 : 0;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
