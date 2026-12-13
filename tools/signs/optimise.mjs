#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

import {
  PHASE1_COLUMNS,
  mergeRows,
  readCsv,
  writeCsv,
} from "./lib/manifest.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, "../..");
const DEFAULT_SIGN_IMAGES = path.resolve(REPO_ROOT, "..", "sign-images");

const SRC_FOLDER = "261213_movie";
const OUT_FOLDER = "optimised";
const LOCAL_STILLS = "260705_meeting";
const OVER_BUDGET_BYTES = 500 * 1024;
const DEFAULT_KEEP_GIF_UNDER = 2 * 1024 * 1024; // 2 MiB

export const PHASE2_COLUMNS = [
  "output_format",
  "output_bytes",
  "webp_bytes",
  "ratio",
  "quality",
  "src_pages",
  "out_pages",
  "src_duration_ms",
  "out_duration_ms",
  "webp_loop",
  "phase2_status",
  "phase2_flags",
];

export const FLAG_COLUMNS = [
  "base",
  "entries",
  "output_format",
  "output_bytes",
  "phase2_status",
  "phase2_flags",
  "gif_bytes",
  "webp_bytes",
  "ratio",
  "quality",
  "src_pages",
  "out_pages",
  "src_duration_ms",
  "out_duration_ms",
];

function usage() {
  console.log(`Phase 2b — build the mixed GIF/WebP upload set

Usage: node tools/signs/optimise.mjs [options]

  --only base1,base2        Limit to image bases
  --quality N               WebP quality for encoded bases (default 80)
  --keep-gif-under BYTES    Keep the source GIF at or below this size
                            (default 2097152 = 2 MiB)
  --overrides FILE          Per-base overrides JSON
                            (default <sign-images>/phase2-overrides.json)
  --clean                   Empty the output folder before rebuilding
  --force                   Re-process bases already marked done
  --sign-images PATH        sign-images folder (default ../../../sign-images)

Per-base overrides: { "<base>": { "quality": 60, "width": 480 } }`);
}

function parseArgs(argv) {
  const options = {
    only: null,
    quality: 80,
    keepGifUnder: DEFAULT_KEEP_GIF_UNDER,
    overridesPath: null,
    clean: false,
    force: false,
    signImages: DEFAULT_SIGN_IMAGES,
  };

  for (let i = 0; i < argv.length; i++) {
    switch (argv[i]) {
      case "--only":
        options.only = new Set(
          argv[++i]
            .split(",")
            .map((value) => value.trim())
            .filter(Boolean),
        );
        break;
      case "--quality":
        options.quality = Number(argv[++i]);
        break;
      case "--keep-gif-under":
        options.keepGifUnder = Number(argv[++i]);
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

  if (!Number.isFinite(options.quality)) options.quality = 80;
  if (!Number.isFinite(options.keepGifUnder)) {
    options.keepGifUnder = DEFAULT_KEEP_GIF_UNDER;
  }
  return options;
}

function loadOverrides(options) {
  const file =
    options.overridesPath ||
    path.join(options.signImages, "phase2-overrides.json");
  if (!fs.existsSync(file)) return {};
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

const sumDelays = (delays) =>
  Array.isArray(delays)
    ? delays.reduce((total, delay) => total + delay, 0)
    : Number(delays || 0);

const effectiveDelays = (delays) =>
  Array.isArray(delays)
    ? delays.reduce((total, delay) => total + (delay < 20 ? 100 : delay), 0)
    : Number(delays || 0);

function expectedOutput(base, keepGif, keepGifUnder) {
  return keepGif ? `${base}.gif` : `${base}.webp`;
}

async function processBase(row, context) {
  const { base } = row;
  const { srcDir, outDir, quality, overrides, keepGifUnder } = context;
  const gifPath = path.join(srcDir, `${base}.gif`);
  const startedAt = Date.now();
  let keepGif = false;

  try {
    if (!fs.existsSync(gifPath)) throw new Error("source GIF missing");
    const gifBytes = fs.statSync(gifPath).size;
    keepGif = gifBytes <= keepGifUnder;

    // Copy the still for every base.
    const stillName = `${base}_1.${row.still_ext}`;
    const stillSrc = path.join(srcDir, stillName);
    if (!fs.existsSync(stillSrc)) {
      throw new Error(`source still missing: ${stillName}`);
    }
    fs.copyFileSync(stillSrc, path.join(outDir, stillName));

    if (keepGif) {
      const outGif = path.join(outDir, `${base}.gif`);
      fs.copyFileSync(gifPath, outGif);
      const staleWebp = path.join(outDir, `${base}.webp`);
      if (fs.existsSync(staleWebp)) fs.rmSync(staleWebp);

      const meta = await sharp(gifPath, { animated: true }).metadata();
      const pages = meta.pages ?? 1;
      const duration = effectiveDelays(meta.delay);
      return {
        kind: "gif",
        row: {
          base,
          output_format: "gif",
          output_bytes: gifBytes,
          webp_bytes: "",
          ratio: 1,
          quality: "",
          src_pages: pages,
          out_pages: pages,
          src_duration_ms: duration,
          out_duration_ms: duration,
          webp_loop: "",
          phase2_status: "ok",
          phase2_flags: "",
        },
        outBytes: gifBytes,
        ms: Date.now() - startedAt,
      };
    }

    const override = overrides[base] || {};
    const webpQuality = Number(override.quality ?? quality);
    const width = override.width ? Number(override.width) : null;

    const meta = await sharp(gifPath, { animated: true }).metadata();
    let pipeline = sharp(gifPath, { animated: true });
    if (width) {
      pipeline = pipeline.resize({ width, withoutEnlargement: true });
    }
    const outPath = path.join(outDir, `${base}.webp`);
    await pipeline
      .webp({ quality: webpQuality, effort: 4, loop: meta.loop ?? 0 })
      .toFile(outPath);
    const staleGif = path.join(outDir, `${base}.gif`);
    if (fs.existsSync(staleGif)) fs.rmSync(staleGif);

    const outMeta = await sharp(outPath, { animated: true }).metadata();
    const outBytes = fs.statSync(outPath).size;

    const srcPages = meta.pages ?? 1;
    const outPages = outMeta.pages ?? 1;
    const srcDuration = effectiveDelays(meta.delay);
    const outDuration = sumDelays(outMeta.delay);
    const srcLoop = meta.loop ?? 0;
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
      kind: uniqueFlags.length ? "flagged" : "ok",
      row: {
        base,
        output_format: "webp",
        output_bytes: outBytes,
        webp_bytes: outBytes,
        ratio: +(outBytes / gifBytes).toFixed(3),
        quality: webpQuality,
        src_pages: srcPages,
        out_pages: outPages,
        src_duration_ms: srcDuration,
        out_duration_ms: outDuration,
        webp_loop: outLoop,
        phase2_status: uniqueFlags.length ? "flagged" : "ok",
        phase2_flags: uniqueFlags.join("; "),
      },
      outBytes,
      flags: uniqueFlags,
      ms: Date.now() - startedAt,
    };
  } catch (error) {
    return {
      kind: "error",
      row: {
        base,
        output_format: keepGif ? "gif" : "webp",
        phase2_status: "error",
        phase2_flags: `error: ${error.message}`,
      },
      error: error.message,
      flags: ["error"],
      ms: Date.now() - startedAt,
    };
  }
}

function formatBytes(bytes) {
  if (!bytes) return "-";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const signImages = options.signImages;
  const srcDir = path.join(signImages, SRC_FOLDER);
  const outDir = path.join(signImages, OUT_FOLDER);
  const manifestPath = path.join(signImages, "manifest.csv");
  const flagsPath = path.join(signImages, "phase2-flags.csv");

  if (!fs.existsSync(manifestPath)) {
    throw new Error(`manifest not found: ${manifestPath}`);
  }
  if (!fs.existsSync(srcDir)) {
    throw new Error(`source folder not found: ${srcDir}`);
  }

  const { rows } = readCsv(manifestPath);
  const phase1Rows = rows.filter((row) => row.status === "ok");
  let selected = phase1Rows;

  if (options.only) {
    const known = new Set(phase1Rows.map((row) => row.base));
    const unknown = [...options.only].filter((base) => !known.has(base));
    if (unknown.length) {
      console.warn(`[warn] unknown bases ignored: ${unknown.join(", ")}`);
    }
    selected = phase1Rows.filter((row) => options.only.has(row.base));
  }

  const queue =
    options.force || options.clean
      ? selected
      : selected.filter((row) => {
          const keepGif = Number(row.gif_bytes) <= options.keepGifUnder;
          const output = expectedOutput(row.base, keepGif, options.keepGifUnder);
          return (
            row.phase2_status !== "ok" ||
            !fs.existsSync(path.join(outDir, output))
          );
        });

  const skipped = selected.length - queue.length;
  console.log(
    `Phase 2b: ${phase1Rows.length} bases, ${queue.length} to build, ${skipped} skipped (resume). Keep GIF ≤ ${formatBytes(options.keepGifUnder)}; WebP q${options.quality}.`,
  );

  const overrides = loadOverrides(options);
  const overrideCount = Object.keys(overrides).length;
  if (overrideCount) {
    console.log(`Overrides loaded for ${overrideCount} base(s).`);
  }

  if (options.clean) {
    fs.rmSync(outDir, { recursive: true, force: true });
  }
  fs.mkdirSync(outDir, { recursive: true });

  const canary = path.join(signImages, LOCAL_STILLS, "aa_small.jpg");
  if (fs.existsSync(canary)) {
    fs.copyFileSync(canary, path.join(outDir, "aa_small.jpg"));
  } else {
    console.warn(`[warn] canary not found: ${canary}`);
  }

  const results = [];
  let completed = 0;
  const startedAt = Date.now();

  for (const row of queue) {
    const result = await processBase(row, {
      srcDir,
      outDir,
      quality: options.quality,
      overrides,
      keepGifUnder: options.keepGifUnder,
    });
    results.push(result);
    completed++;

    const detail =
      result.kind === "error"
        ? result.error
        : result.kind === "gif"
          ? `kept ${formatBytes(result.outBytes)}`
          : `${formatBytes(result.outBytes)} (${result.row.ratio}) q${result.row.quality}`;
    const flagText = result.row.phase2_flags
      ? ` [${result.row.phase2_flags}]`
      : "";
    console.log(
      `[${completed}/${queue.length}] ${row.base} → ${result.kind} ${detail}${flagText} ${(result.ms / 1000).toFixed(1)}s`,
    );
  }

  const phase2Rows = results.map((result) => result.row);
  const merged = mergeRows(rows, phase2Rows);
  writeCsv(manifestPath, merged, [...PHASE1_COLUMNS, ...PHASE2_COLUMNS]);

  const flagged = merged.filter(
    (row) => row.phase2_status === "flagged" || row.phase2_status === "error",
  );
  writeCsv(
    flagsPath,
    flagged.map((row) => ({
      base: row.base,
      entries: row.entries,
      output_format: row.output_format,
      output_bytes: row.output_bytes,
      phase2_status: row.phase2_status,
      phase2_flags: row.phase2_flags,
      gif_bytes: row.gif_bytes,
      webp_bytes: row.webp_bytes,
      ratio: row.ratio,
      quality: row.quality,
      src_pages: row.src_pages,
      out_pages: row.out_pages,
      src_duration_ms: row.src_duration_ms,
      out_duration_ms: row.out_duration_ms,
    })),
    FLAG_COLUMNS,
  );

  const keptGif = results.filter((result) => result.kind === "gif").length;
  const webpOk = results.filter((result) => result.kind === "ok").length;
  const webpFlagged = results.filter(
    (result) => result.kind === "flagged",
  ).length;
  const errors = results.filter((result) => result.kind === "error").length;

  const gifRows = merged.filter((row) => row.output_format === "gif");
  const webpRows = merged.filter((row) => row.output_format === "webp");
  const totalGif = merged.reduce(
    (total, row) => total + Number(row.gif_bytes || 0),
    0,
  );
  const totalOutput = merged.reduce(
    (total, row) => total + Number(row.output_bytes || 0),
    0,
  );

  console.log("\nSummary");
  console.log(`  built:     ${results.length}`);
  console.log(`  kept GIF:  ${keptGif}`);
  console.log(`  WebP:      ${webpOk + webpFlagged} (${webpFlagged} flagged)`);
  console.log(`  errors:    ${errors}`);
  console.log(`  skipped:   ${skipped}`);
  console.log(`  set:       ${gifRows.length} GIF bases + ${webpRows.length} WebP bases`);
  console.log(`  gif total:    ${formatBytes(totalGif)}`);
  console.log(`  output total: ${formatBytes(totalOutput)}`);
  console.log(`  flags:     ${flagsPath} (${flagged.length} row(s))`);
  console.log(`  manifest:  ${manifestPath}`);

  const largest = webpRows
    .filter((row) => Number(row.output_bytes) > 0)
    .sort((a, b) => Number(b.output_bytes) - Number(a.output_bytes))
    .slice(0, 20);
  console.log("\nLargest WebP outputs:");
  for (const row of largest) {
    console.log(
      `  ${row.base}: ${formatBytes(Number(row.output_bytes))} (ratio ${row.ratio})${row.phase2_flags ? ` [${row.phase2_flags}]` : ""}`,
    );
  }

  if (flagged.length) {
    console.log("\nNeeds review:");
    for (const row of flagged) {
      console.log(`  ${row.base}: ${row.phase2_flags}`);
    }
  }

  process.exitCode = errors ? 1 : 0;
  const elapsed = ((Date.now() - startedAt) / 1000).toFixed(0);
  console.log(`\nDone in ${elapsed}s.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
