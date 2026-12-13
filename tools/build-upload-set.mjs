#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

import sharp from "sharp";

import {
  DEFAULT_SIGN_IMAGES,
  REPO_ROOT,
  batchPaths,
  claimScratch,
  relativeUrl,
  resolveBatchId,
} from "./lib/batch.mjs";
import { loadEntries } from "./lib/data.mjs";
import { resolveEntries } from "./lib/entries.mjs";
import { teeConsole } from "./lib/log.mjs";
import { writeCsv } from "./lib/manifest.mjs";

const DATA_DIR = path.join(REPO_ROOT, "app", "data");
const KEEP_GIF_UNDER = 2 * 1024 * 1024; // Phase 2b: keep pristine GIFs ≤ 2 MiB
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
  console.log(`Sign bank — build the upload set and quality page

Usage: node tools/build-upload-set.mjs [options]

  --letter X           Batch letter (shorthand for --batch letterX)
  --batch ID           Batch record id (default from --letter)
  --sign-images PATH   sign-images folder (default ../sign-images)
  --quality N          WebP quality (default 80)
  --overrides FILE     Per-base overrides JSON
                       (default <records>/overrides.json)
  --force              Re-encode even when an output already exists

Reads <records>/insertions.json and preview-manifest.json. Writes
<sign-images>/batches-upload/ plus manifest.csv, flags.csv and
quality-review.html in the batch record.`);
}

function parseArgs(argv) {
  const options = {
    batch: null,
    letter: null,
    signImages: DEFAULT_SIGN_IMAGES,
    quality: 80,
    overridesPath: null,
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
      case "--quality":
        options.quality = Number(argv[++i]);
        break;
      case "--overrides":
        options.overridesPath = path.resolve(argv[++i]);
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
  const gifOutPath = path.join(outDir, `${entry.base}.gif`);
  const webpOutPath = path.join(outDir, `${entry.base}.webp`);
  const startedAt = Date.now();

  fs.copyFileSync(stillSource, stillPath);
  const gifBytes = fs.statSync(gifPath).size;
  const stillBytes = fs.statSync(stillPath).size;
  const srcMeta = await sharp(gifPath, { animated: true }).metadata();
  const srcPages = srcMeta.pages ?? 1;
  const srcDuration = effectiveDelays(srcMeta.delay);
  const srcLoop = srcMeta.loop ?? 0;

  const keepGif = gifBytes <= KEEP_GIF_UNDER;
  let outputFormat;
  let outMeta;
  let outBytes;
  let qualityUsed = "";
  let width = "";
  let reused = false;

  if (keepGif) {
    outputFormat = "gif";
    fs.rmSync(webpOutPath, { force: true });
    if (force || !fs.existsSync(gifOutPath) || fs.statSync(gifOutPath).size === 0) {
      fs.copyFileSync(gifPath, gifOutPath);
    }
    outMeta = srcMeta;
    outBytes = fs.statSync(gifOutPath).size;
    width = outMeta.width ?? "";
  } else {
    outputFormat = "webp";
    fs.rmSync(gifOutPath, { force: true });
    const override = overrides[entry.base] || {};
    const webpQuality = Number(override.quality ?? quality);
    const overrideWidth = override.width ? Number(override.width) : null;
    qualityUsed = webpQuality;

    if (!force && fs.existsSync(webpOutPath) && fs.statSync(webpOutPath).size > 0) {
      reused = true;
    } else {
      const first = await writeWebp(gifPath, webpOutPath, {
        width: overrideWidth,
        quality: webpQuality,
        loop: srcLoop,
      });

      if (!overrideWidth && first.bytes >= gifBytes && (srcMeta.width ?? 0) > 720) {
        const retryPath = path.join(outDir, `${entry.base}.w720.webp`);
        const retry = await writeWebp(gifPath, retryPath, {
          width: 720,
          quality: webpQuality,
          loop: srcLoop,
        });
        if (retry.bytes < first.bytes) {
          fs.rmSync(webpOutPath);
          fs.renameSync(retryPath, webpOutPath);
        } else {
          fs.rmSync(retryPath);
        }
      }
    }

    outMeta = await sharp(webpOutPath, { animated: true }).metadata();
    outBytes = fs.statSync(webpOutPath).size;
    width = outMeta.width ?? "";
  }

  const outPages = outMeta.pages ?? 1;
  const outDuration = sumDelays(outMeta.delay);
  const outLoop = outMeta.loop ?? 0;

  const flags = [];
  if (outBytes > OVER_BUDGET_BYTES) flags.push("over_budget");
  if (srcPages !== outPages) flags.push("timing_mismatch");
  const tolerance = Math.max(100, srcDuration * 0.05);
  if (Math.abs(outDuration - srcDuration) > tolerance) {
    flags.push("timing_mismatch");
  }
  if (outputFormat === "webp" && outBytes >= gifBytes) {
    flags.push("webp_not_smaller");
  }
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
      format_animated: outputFormat,
      gif_bytes: gifBytes,
      still_bytes: stillBytes,
      output_format: outputFormat,
      output_bytes: outBytes,
      ratio:
        outputFormat === "webp" ? +(outBytes / gifBytes).toFixed(3) : 1,
      quality: qualityUsed,
      width,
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

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function qualityPage({ batchId, rows, previewBase, uploadBase }) {
  const own = rows.filter((row) => row.kind === "own");
  const flagged = own
    .filter((row) => row.status === "flagged" || row.status === "error")
    .sort((a, b) => Number(b.output_bytes || 0) - Number(a.output_bytes || 0));
  const largest = own
    .filter((row) => !flagged.includes(row))
    .sort((a, b) => Number(b.output_bytes || 0) - Number(a.output_bytes || 0))
    .slice(0, 20);
  const aliases = rows.filter((row) => row.kind === "alias");
  const placeholders = rows.filter((row) => row.kind === "placeholder");

  const totalGif = own.reduce((total, row) => total + Number(row.gif_bytes || 0), 0);
  const totalOutput = own.reduce(
    (total, row) => total + Number(row.output_bytes || 0),
    0,
  );
  const generated = new Date().toISOString();

  const card = (row) => {
    const name = escapeHtml(row.name);
    const base = escapeHtml(row.base);
    const isGif = row.output_format === "gif";
    const outputLabel = isGif ? "GIF (copy)" : "WebP";
    const outputFile = `${base}.${row.output_format}`;
    const flags = row.flags
      ? `<span class="badge ${row.status === "error" ? "error" : ""}">${escapeHtml(row.flags)}</span>`
      : "";
    const meta = isGif
      ? `GIF · ${formatBytes(row.output_bytes)}`
      : `WebP · ${formatBytes(row.output_bytes)} · ratio ${escapeHtml(row.ratio || "-")} · q${escapeHtml(row.quality || "-")}`;
    return `<article class="card">
    <header>
      <h3>${name}</h3>
      <p class="meta">${base} · ${escapeHtml(row.variant || "-")} · width ${escapeHtml(row.width || "-")}</p>
      ${flags}
    </header>
    <div class="compare">
      <figure>
        <img loading="lazy" decoding="async" alt="GIF ${name}"
          src="${previewBase}/${escapeHtml(row.gif_file)}" data-src="${previewBase}/${escapeHtml(row.gif_file)}" />
        <figcaption>GIF · ${formatBytes(row.gif_bytes)}</figcaption>
      </figure>
      <figure>
        <img loading="lazy" decoding="async" alt="${outputLabel} ${name}"
          src="${uploadBase}/${outputFile}" data-src="${uploadBase}/${outputFile}" />
        <figcaption>${meta}</figcaption>
      </figure>
    </div>
    <p class="metrics">frames ${escapeHtml(row.src_pages || "-")} → ${escapeHtml(row.out_pages || "-")}
      · ${escapeHtml(row.src_duration_ms || "-")} ms → ${escapeHtml(row.out_duration_ms || "-")} ms</p>
    <button type="button" class="replay">Replay</button>
  </article>`;
  };

  const aliasList = aliases
    .map(
      (row) =>
        `<li><strong>${escapeHtml(row.name)}</strong> reuses <code>${escapeHtml(row.base)}</code> (${escapeHtml(row.alias_of)}) — no new assets</li>`,
    )
    .join("");
  const placeholderList = placeholders
    .map(
      (row) =>
        `<li><strong>${escapeHtml(row.name)}</strong> uses <code>not_found.gif</code> + <code>not_found_1.png</code> (uploaded with this set)</li>`,
    )
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(batchId)} — quality review</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 24px; font: 14px/1.5 system-ui, "Segoe UI", sans-serif; background: #f6f6f4; color: #1b1b1a; }
  h1 { margin: 0 0 4px; font-size: 22px; }
  h2 { margin: 32px 0 12px; font-size: 18px; }
  h3 { margin: 0; font-size: 15px; }
  p { margin: 0; }
  code { background: #f0f0ee; padding: 1px 5px; border-radius: 4px; }
  .summary { color: #555; }
  .summary strong { color: #1b1b1a; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(420px, 1fr)); gap: 16px; }
  .card { background: #fff; border: 1px solid #ddd; border-radius: 10px; padding: 12px; }
  .card header { display: flex; flex-direction: column; gap: 4px; margin-bottom: 10px; }
  .meta { color: #666; font-size: 12px; }
  .badge { display: inline-block; width: fit-content; padding: 1px 8px; border-radius: 999px; background: #fff1d6; border: 1px solid #e8c37a; font-size: 12px; }
  .badge.error { background: #ffe3e3; border-color: #e89090; }
  .compare { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  figure { margin: 0; display: flex; flex-direction: column; gap: 4px; }
  figure img { width: 100%; max-height: 240px; object-fit: contain; background: #f0f0ee; border-radius: 6px; }
  figcaption { color: #555; font-size: 12px; font-variant-numeric: tabular-nums; }
  .metrics { margin-top: 8px; color: #666; font-size: 12px; font-variant-numeric: tabular-nums; }
  .replay { margin-top: 8px; padding: 4px 10px; border-radius: 6px; border: 1px solid #bbb; background: #fafafa; cursor: pointer; }
  .replay:hover { background: #eee; }
  .empty { color: #666; }
  ul { margin: 0; padding-left: 20px; }
  li { margin: 2px 0; }
</style>
</head>
<body>
  <h1>${escapeHtml(batchId)} — quality review</h1>
  <p class="summary">Generated ${escapeHtml(generated)} · <strong>${own.length}</strong> asset entries
    · source GIF ${formatBytes(totalGif)} → output ${formatBytes(totalOutput)}
    · flags <strong>${flagged.length}</strong>
    · <a href="manifest.csv">manifest.csv</a> · <a href="flags.csv">flags.csv</a></p>

  <h2>Aliases and placeholder</h2>
  <ul>${aliasList}${placeholderList}</ul>

  <h2>Needs review (${flagged.length})</h2>
  ${flagged.length ? `<div class="grid">${flagged.map(card).join("\n")}</div>` : '<p class="empty">No flagged rows.</p>'}

  ${largest.length ? `<h2>Largest outputs (top ${largest.length})</h2><div class="grid">${largest.map(card).join("\n")}</div>` : ""}

  <script>
    document.querySelectorAll(".replay").forEach((button) => {
      button.addEventListener("click", () => {
        const card = button.closest(".card");
        card.querySelectorAll("img[data-src]").forEach((img) => {
          const src = img.dataset.src;
          img.src = "";
          setTimeout(() => { img.src = src; }, 40);
        });
      });
    });
  </script>
</body>
</html>
`;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const batchId = resolveBatchId(options);
  if (!batchId) throw new Error("pass --letter X or --batch ID");

  const paths = batchPaths(options.signImages, batchId);
  const jsonPath = path.join(paths.recordsDir, "insertions.json");
  const manifestPath = path.join(paths.recordsDir, "preview-manifest.json");
  const overridesFile =
    options.overridesPath || path.join(paths.recordsDir, "overrides.json");

  for (const file of [jsonPath, manifestPath]) {
    if (!fs.existsSync(file)) throw new Error(`missing ${file}`);
  }

  const payload = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  if (payload.batch && payload.batch !== batchId) {
    throw new Error(`insertions belong to ${payload.batch}, not ${batchId}`);
  }
  const preview = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  if (preview.batch && preview.batch !== batchId) {
    throw new Error(`previews belong to ${preview.batch}, not ${batchId}`);
  }

  const uploadDir = claimScratch(options.signImages, "upload", batchId);
  console.log(`Log: ${teeConsole(path.join(paths.recordsDir, "build.log"))}`);

  const dataEntries = loadEntries(DATA_DIR);
  const { entries, problems } = resolveEntries({
    cards: payload.cards,
    previewVariants: preview.variants,
    dataEntries,
    previewDir: paths.previewDir,
    assetsDir: paths.assetsDir,
    checkFiles: true,
  });

  if (problems.length) {
    console.error(`Cannot build — ${problems.length} problem(s):`);
    for (const problem of problems) console.error(`  ${problem}`);
    process.exitCode = 1;
    return;
  }

  const overrides = fs.existsSync(overridesFile)
    ? JSON.parse(fs.readFileSync(overridesFile, "utf8"))
    : {};

  const own = entries.filter((entry) => entry.kind === "own");
  const placeholder = entries.filter((entry) => entry.kind === "placeholder");
  const aliases = entries.filter((entry) => entry.kind === "alias");

  console.log(
    `Build ${batchId}: ${own.length} own, ${aliases.length} alias, ${placeholder.length} placeholder · q${options.quality}` +
      (Object.keys(overrides).length ? ` · ${Object.keys(overrides).length} override(s)` : ""),
  );

  const context = {
    previewDir: paths.previewDir,
    outDir: uploadDir,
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
        `[${index}/${own.length}] ${entry.base} → ${result.row.output_format} ${formatBytes(result.row.output_bytes)}` +
          ` (${result.row.ratio})${result.reused ? " reused" : ""}${flags}`,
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
        format_animated: "",
        status: "error",
        flags: `error: ${error.message}`,
      });
      console.log(`[${index}/${own.length}] ${entry.base} → ERROR ${error.message}`);
    }
  }

  for (const entry of placeholder) {
    const gifSource = path.join(paths.assetsDir, "not_found.gif");
    const stillSource = path.join(paths.assetsDir, "not_found_1.png");
    fs.copyFileSync(gifSource, path.join(uploadDir, "not_found.gif"));
    fs.copyFileSync(stillSource, path.join(uploadDir, "not_found_1.png"));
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

  const manifestCsv = path.join(paths.recordsDir, "manifest.csv");
  const flagsCsv = path.join(paths.recordsDir, "flags.csv");
  writeCsv(manifestCsv, rows, COLUMNS);
  const flagged = rows.filter(
    (row) => row.status === "flagged" || row.status === "error",
  );
  writeCsv(flagsCsv, flagged, FLAG_COLUMNS);

  const qualityPath = path.join(paths.recordsDir, "quality-review.html");
  fs.writeFileSync(
    qualityPath,
    qualityPage({
      batchId,
      rows,
      previewBase: relativeUrl(paths.recordsDir, paths.previewDir),
      uploadBase: relativeUrl(paths.recordsDir, uploadDir),
    }),
    "utf8",
  );

  const files = fs.readdirSync(uploadDir);
  const empty = files.filter(
    (file) => fs.statSync(path.join(uploadDir, file)).size === 0,
  );
  const errors = rows.filter((row) => row.status === "error").length;

  console.log("\nSummary");
  console.log(`  batch:     ${batchId}`);
  console.log(`  entries:   ${entries.length} (${own.length} own, ${aliases.length} alias, ${placeholder.length} placeholder)`);
  console.log(`  files:     ${files.length}`);
  console.log(`  empty:     ${empty.length}`);
  console.log(`  errors:    ${errors}`);
  console.log(`  flagged:   ${flagged.length}`);
  console.log(`  gif total: ${formatBytes(totalGif)} → ${formatBytes(totalOutput)}`);
  console.log(`  manifest:  ${manifestCsv}`);
  console.log(`  flags:     ${flagsCsv}`);
  console.log(`  quality:   ${qualityPath}`);

  process.exitCode = errors ? 1 : 0;
}

main().catch((error) => {
  console.error(`Error: ${error.message}`);
  process.exit(1);
});
