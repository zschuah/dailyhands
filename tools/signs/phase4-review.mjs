#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { readCsv } from "./lib/manifest.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, "../..");
const DEFAULT_SIGN_IMAGES = path.resolve(REPO_ROOT, "..", "sign-images");

const PREVIEW_FOLDER = "phase3-preview";
const UPLOAD_FOLDER = "phase4-upload";

function parseArgs(argv) {
  const options = { signImages: DEFAULT_SIGN_IMAGES, output: null };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--sign-images") options.signImages = path.resolve(argv[++i]);
    else if (argv[i] === "--output") options.output = path.resolve(argv[++i]);
    else if (argv[i] === "--help" || argv[i] === "-h") {
      console.log(
        "Usage: node tools/signs/phase4-review.mjs [--sign-images PATH] [--output FILE]",
      );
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

function card(row) {
  const name = escapeHtml(row.name);
  const base = escapeHtml(row.base);
  const flags = row.flags
    ? `<span class="badge ${row.status === "error" ? "error" : ""}">${escapeHtml(row.flags)}</span>`
    : "";
  return `<article class="card">
    <header>
      <h3>${name}</h3>
      <p class="meta">${base} · ${escapeHtml(row.variant || "-")} · width ${escapeHtml(row.width || "-")}</p>
      ${flags}
    </header>
    <div class="compare">
      <figure>
        <img loading="lazy" decoding="async" alt="GIF ${name}"
          src="${PREVIEW_FOLDER}/${escapeHtml(row.gif_file)}" data-src="${PREVIEW_FOLDER}/${escapeHtml(row.gif_file)}" />
        <figcaption>GIF · ${formatBytes(row.gif_bytes)}</figcaption>
      </figure>
      <figure>
        <img loading="lazy" decoding="async" alt="WebP ${name}"
          src="${UPLOAD_FOLDER}/${base}.webp" data-src="${UPLOAD_FOLDER}/${base}.webp" />
        <figcaption>WebP · ${formatBytes(row.output_bytes)} · ratio ${escapeHtml(row.ratio || "-")} · q${escapeHtml(row.quality || "-")}</figcaption>
      </figure>
    </div>
    <p class="metrics">frames ${escapeHtml(row.src_pages || "-")} → ${escapeHtml(row.out_pages || "-")}
      · ${escapeHtml(row.src_duration_ms || "-")} ms → ${escapeHtml(row.out_duration_ms || "-")} ms</p>
    <button type="button" class="replay">Replay</button>
  </article>`;
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const signImages = options.signImages;
  const manifestPath = path.join(signImages, "phase4-manifest.csv");
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`manifest not found: ${manifestPath}`);
  }

  const { rows } = readCsv(manifestPath);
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

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Phase 4 — quality review</title>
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
  <h1>Phase 4 — quality review</h1>
  <p class="summary">Generated ${escapeHtml(generated)} · <strong>${own.length}</strong> encoded entries
    · source GIF ${formatBytes(totalGif)} → WebP ${formatBytes(totalOutput)}
    · flags <strong>${flagged.length}</strong>
    · <a href="phase4-manifest.csv">phase4-manifest.csv</a> · <a href="phase4-flags.csv">phase4-flags.csv</a></p>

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

  const output = options.output || path.join(signImages, "phase4-quality-review.html");
  fs.writeFileSync(output, html, "utf8");
  console.log(`Wrote ${output}`);
  console.log(
    `  encoded: ${own.length}, flagged: ${flagged.length}, largest: ${largest.length}, aliases: ${aliases.length}, placeholder: ${placeholders.length}`,
  );
}

main();
