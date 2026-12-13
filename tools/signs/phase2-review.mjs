#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { readCsv } from "./lib/manifest.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, "../..");
const DEFAULT_SIGN_IMAGES = path.resolve(REPO_ROOT, "..", "sign-images");

const SRC_FOLDER = "261213_movie";
const OUT_FOLDER = "optimised";

function parseArgs(argv) {
  const options = { signImages: DEFAULT_SIGN_IMAGES, output: null };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--sign-images") options.signImages = path.resolve(argv[++i]);
    else if (argv[i] === "--output") options.output = path.resolve(argv[++i]);
    else if (argv[i] === "--help" || argv[i] === "-h") {
      console.log("Usage: node tools/signs/phase2-review.mjs [--sign-images PATH] [--output FILE]");
      process.exit(0);
    } else throw new Error(`unknown argument: ${argv[i]}`);
  }
  return options;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatBytes(bytes) {
  const value = Number(bytes);
  if (!value) return "-";
  if (value >= 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(2)} MB`;
  return `${(value / 1024).toFixed(1)} KB`;
}

function card(row, { missingWebp = false } = {}) {
  const base = escapeHtml(row.base);
  const gifBytes = formatBytes(row.gif_bytes);
  const webpBytes = formatBytes(row.webp_bytes);
  const flags = row.phase2_flags
    ? `<span class="badge ${row.phase2_status === "error" ? "error" : ""}">${escapeHtml(row.phase2_flags)}</span>`
    : "";

  const webpPanel = missingWebp
    ? `<figure class="missing"><div>WebP not produced</div><figcaption>${escapeHtml(row.phase2_flags)}</figcaption></figure>`
    : `<figure>
        <img loading="lazy" decoding="async" alt="WebP ${base}"
          src="${OUT_FOLDER}/${base}.webp" data-src="${OUT_FOLDER}/${base}.webp" />
        <figcaption>WebP · ${webpBytes} · ratio ${escapeHtml(row.ratio || "-")} · q${escapeHtml(row.quality || "-")}</figcaption>
      </figure>`;

  return `<article class="card">
    <header>
      <h3>${base}</h3>
      <p class="meta">${escapeHtml(row.entries)} · ${escapeHtml(row.variant_label || "-")}</p>
      ${flags}
    </header>
    <div class="compare">
      <figure>
        <img loading="lazy" decoding="async" alt="GIF ${base}"
          src="${SRC_FOLDER}/${base}.gif" data-src="${SRC_FOLDER}/${base}.gif" />
        <figcaption>GIF · ${gifBytes}</figcaption>
      </figure>
      ${webpPanel}
    </div>
    <p class="metrics">frames ${escapeHtml(row.src_pages || "-")} → ${escapeHtml(row.out_pages || "-")}
      · ${escapeHtml(row.src_duration_ms || "-")} ms → ${escapeHtml(row.out_duration_ms || "-")} ms</p>
    ${missingWebp ? "" : '<button type="button" class="replay">Replay</button>'}
  </article>`;
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const signImages = options.signImages;
  const manifestPath = path.join(signImages, "manifest.csv");
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`manifest not found: ${manifestPath}`);
  }

  const { rows } = readCsv(manifestPath);
  const withOutput = rows.filter((row) => row.output_format);
  const gifRows = withOutput.filter((row) => row.output_format === "gif");
  const webpRows = withOutput.filter((row) => row.output_format === "webp");
  const flagged = webpRows
    .filter((row) => row.phase2_status === "flagged" || row.phase2_status === "error")
    .sort((a, b) => Number(b.output_bytes || 0) - Number(a.output_bytes || 0));
  const largest = webpRows
    .filter(
      (row) =>
        !flagged.includes(row) &&
        Number(row.output_bytes || 0) > 0,
    )
    .sort((a, b) => Number(b.output_bytes || 0) - Number(a.output_bytes || 0))
    .slice(0, 20);

  const totalGif = withOutput.reduce(
    (total, row) => total + Number(row.gif_bytes || 0),
    0,
  );
  const totalOutput = withOutput.reduce(
    (total, row) => total + Number(row.output_bytes || 0),
    0,
  );
  const generated = new Date().toISOString();

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Phase 2 — WebP review</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 24px; font: 14px/1.5 system-ui, Segoe UI, sans-serif; background: #f6f6f4; color: #1b1b1a; }
  h1 { margin: 0 0 4px; font-size: 22px; }
  h2 { margin: 32px 0 12px; font-size: 18px; }
  h3 { margin: 0; font-size: 15px; }
  p { margin: 0; }
  a { color: #0b62d6; }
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
  figure.missing div { display: grid; place-items: center; min-height: 160px; background: #f0f0ee; border-radius: 6px; color: #777; }
  .metrics { margin-top: 8px; color: #666; font-size: 12px; font-variant-numeric: tabular-nums; }
  .replay { margin-top: 8px; padding: 4px 10px; border-radius: 6px; border: 1px solid #bbb; background: #fafafa; cursor: pointer; }
  .replay:hover { background: #eee; }
  .empty { color: #666; }
</style>
</head>
<body>
  <h1>Phase 2 — WebP review</h1>
  <p class="summary">Generated ${escapeHtml(generated)} · <strong>${withOutput.length}</strong> bases
    (${gifRows.length} GIF kept, ${webpRows.length} WebP)
    · source GIF ${formatBytes(totalGif)} → output set ${formatBytes(totalOutput)}
    · flags <strong>${flagged.length}</strong>
    · <a href="manifest.csv">manifest.csv</a> · <a href="phase2-flags.csv">phase2-flags.csv</a></p>

  <h2>Needs review (${flagged.length})</h2>
  ${flagged.length ? `<div class="grid">${flagged.map((row) => card(row, { missingWebp: row.phase2_status === "error" })).join("\n")}</div>` : '<p class="empty">No flagged rows.</p>'}

  <h2>Largest outputs (top ${largest.length})</h2>
  ${largest.length ? `<div class="grid">${largest.map((row) => card(row)).join("\n")}</div>` : '<p class="empty">Nothing to show.</p>'}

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

  const output = options.output || path.join(signImages, "phase2-review.html");
  fs.writeFileSync(output, html, "utf8");
  console.log(`Wrote ${output}`);
  console.log(
    `  bases: ${withOutput.length} (${gifRows.length} GIF, ${webpRows.length} WebP), flagged: ${flagged.length}, largest: ${largest.length}`,
  );
}

main();
