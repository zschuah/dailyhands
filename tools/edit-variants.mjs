#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

import {
  DEFAULT_SIGN_IMAGES,
  REPO_ROOT,
  batchPaths,
  relativeUrl,
  resolveBatchId,
} from "./lib/batch.mjs";
import { loadBases, loadEntries } from "./lib/data.mjs";
import { generateId } from "./lib/ids.mjs";
import {
  LESSONS,
  loadGlossaryLessons,
  normaliseName,
} from "./lib/lessons.mjs";

const DATA_DIR = path.join(REPO_ROOT, "app", "data");
const HASH_UMD = path.join(
  REPO_ROOT,
  "node_modules",
  "hash-it",
  "dist",
  "umd",
  "index.js",
);
const CLIENT = path.join(REPO_ROOT, "tools", "lib", "editor.client.js");

function usage() {
  console.log(`Sign bank — build the variant/naming review editor

Usage: node tools/edit-variants.mjs [options]

  --letter X           Batch letter (shorthand for --batch letterX)
  --batch ID           Batch record id (default from --letter)
  --sign-images PATH   sign-images folder (default ../sign-images)

Reads <sign-images>/batches/<id>/remaining-words.json and preview-manifest.json, then
writes <sign-images>/editor.html.`);
}

function parseArgs(argv) {
  const options = {
    batch: null,
    letter: null,
    signImages: DEFAULT_SIGN_IMAGES,
  };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--batch") options.batch = argv[++i];
    else if (argv[i] === "--letter") options.letter = argv[++i];
    else if (argv[i] === "--sign-images") options.signImages = path.resolve(argv[++i]);
    else if (argv[i] === "--help" || argv[i] === "-h") {
      usage();
      process.exit(0);
    } else throw new Error(`unknown argument: ${argv[i]}`);
  }
  return options;
}

const titleCase = (label) =>
  label.replace(/\(([^)]+)\)/g, (match, inner) => {
    const value = inner.trim();
    return `(${value.charAt(0).toUpperCase()}${value.slice(1)})`;
  });

const slug = (name) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

function loadTags(dataDir) {
  const tags = new Set();
  for (const file of fs.readdirSync(dataDir).filter((f) => f.endsWith(".ts"))) {
    const source = fs.readFileSync(path.join(dataDir, file), "utf8");
    for (const match of source.matchAll(/tags:\s*\[([^\]]*)\]/g)) {
      for (const tag of match[1].matchAll(/"([^"]+)"/g)) tags.add(tag[1]);
    }
  }
  return [...tags].sort();
}

function loadExisting() {
  const bases = loadBases(DATA_DIR);
  const names = new Set();
  for (const entry of bases.values()) {
    for (const name of entry.names) names.add(name);
  }
  const lessonByName = new Map();
  for (const entry of loadEntries(DATA_DIR)) {
    const key = normaliseName(entry.name);
    if (key && entry.lesson && !lessonByName.has(key)) {
      lessonByName.set(key, entry.lesson);
    }
  }
  return {
    names: [...names].sort((a, b) => a.localeCompare(b)),
    bases: [...bases.keys()].sort(),
    tags: loadTags(DATA_DIR),
    lessonByName,
  };
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const batchId = resolveBatchId(options);
  if (!batchId) throw new Error("pass --letter X or --batch ID");

  const paths = batchPaths(options.signImages, batchId);
  const remainingWordsPath = path.join(paths.recordsDir, "remaining-words.json");
  const manifestPath = path.join(paths.recordsDir, "preview-manifest.json");
  const glossaryPath = path.join(options.signImages, "glossary.csv");
  const outputDir = path.dirname(paths.previewDir);
  const outputPath = path.join(outputDir, "editor.html");

  for (const file of [remainingWordsPath, manifestPath, glossaryPath, HASH_UMD, CLIENT]) {
    if (!fs.existsSync(file)) {
      throw new Error(
        `missing ${file} — run signs:check and signs:preview first`,
      );
    }
  }

  const remainingWordsPayload = JSON.parse(fs.readFileSync(remainingWordsPath, "utf8"));
  const preview = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  if (preview.batch && preview.batch !== batchId) {
    throw new Error(`previews belong to ${preview.batch}, not ${batchId}`);
  }
  const existing = loadExisting();
  const glossaryLessons = loadGlossaryLessons(glossaryPath);

  const missing = [];
  for (const remainingWord of remainingWordsPayload.remainingWords) {
    if (remainingWord.empty || remainingWord.error) continue;
    for (const variant of remainingWord.variants) {
      const item = preview.variants[variant.label];
      if (!item) {
        missing.push(`${remainingWord.word} / ${variant.label}: no preview entry`);
        continue;
      }
      const gifPath = path.join(paths.previewDir, item.gifFile);
      if (!fs.existsSync(gifPath)) {
        missing.push(`${remainingWord.word} / ${variant.label}: ${item.gifFile} missing`);
      }
    }
  }
  if (missing.length) {
    console.error(`Preview assets are incomplete (${missing.length}):`);
    for (const line of missing.slice(0, 20)) console.error(`  ${line}`);
    if (missing.length > 20) console.error(`  …and ${missing.length - 20} more`);
    console.error("Re-run: npm run signs:preview");
    process.exitCode = 1;
    return;
  }

  const remainingWords = remainingWordsPayload.remainingWords.map((remainingWord) => {
    const word = remainingWord.word.trim();
    const name = titleCase(word);
    return {
      word,
      param: remainingWord.param,
      link: remainingWord.link,
      empty: Boolean(remainingWord.empty),
      error: remainingWord.error || "",
      variants: (remainingWord.variants || []).map((variant) => {
        const item = preview.variants[variant.label] || {};
        return {
          label: variant.label,
          gifFile: item.gifFile || "",
          stillFile: item.stillFile || "",
          stillExt: item.stillExt || "",
        };
      }),
      defaultName: name,
      defaultBase: slug(name),
      defaultId: generateId(name),
      defaultLesson:
        glossaryLessons.get(normaliseName(name)) ||
        existing.lessonByName.get(normaliseName(name)) ||
        "",
    };
  });

  const addable = remainingWords.filter((remainingWord) => !remainingWord.empty && !remainingWord.error);
  const empty = remainingWords.filter((remainingWord) => remainingWord.empty);
  const variantCount = addable.reduce(
    (total, remainingWord) => total + remainingWord.variants.length,
    0,
  );

  const payload = {
    batch: batchId,
    previewBase: relativeUrl(outputDir, paths.previewDir),
    generatedAt: remainingWordsPayload.generatedAt,
    summary: {
      remainingWords: remainingWords.length,
      addable: addable.length,
      empty: empty.length,
      variants: variantCount,
    },
    remainingWords,
    existing: {
      names: existing.names,
      bases: existing.bases,
      tags: existing.tags,
    },
    lessons: LESSONS,
  };

  const umd = fs.readFileSync(HASH_UMD, "utf8");
  const client = fs.readFileSync(CLIENT, "utf8");
  const payloadJson = JSON.stringify(payload).replace(/</g, "\\u003c");

  const generated = new Date().toLocaleString();

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Sign batch ${batchId} — review</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 0 20px 120px; font: 14px/1.5 system-ui, "Segoe UI", sans-serif; background: #f6f6f4; color: #1b1b1a; }
  h1 { margin: 0; font-size: 21px; }
  h2 { margin: 0; font-size: 17px; }
  h3 { margin: 0; font-size: 15px; }
  p { margin: 0; }
  a { color: #0b62d6; }
  .topbar { position: sticky; top: 0; z-index: 10; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 0; background: rgba(246,246,244,.96); border-bottom: 1px solid #ddd; backdrop-filter: blur(4px); }
  .sub { color: #666; font-size: 12px; margin-top: 2px; }
  .status { font-size: 13px; color: #333; font-variant-numeric: tabular-nums; }
  .status strong { color: #111; }
  .status-error { color: #b42318; font-weight: 600; }
  .toolbar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 10px 0 16px; }
  .toolbar button, .looks-good, .reset-base { padding: 5px 11px; border: 1px solid #bbb; background: #fff; border-radius: 7px; cursor: pointer; font: inherit; }
  .toolbar button:hover, .looks-good:hover, .reset-base:hover { background: #eee; }
  .toolbar button.active { background: #1b1b1a; color: #fff; border-color: #1b1b1a; }
  #export-btn { background: #166534; color: #fff; border-color: #166534; font-weight: 600; }
  #export-btn:hover { background: #14532d; }
  .section { margin-top: 26px; }
  .section-header { display: flex; align-items: baseline; gap: 12px; margin-bottom: 10px; }
  .section-count { color: #777; font-size: 12px; }
  .looks-good { margin-left: auto; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(430px, 1fr)); gap: 14px; }
  .card { background: #fff; border: 1px solid #ddd; border-radius: 10px; padding: 12px; display: flex; flex-direction: column; gap: 10px; }
  .card.has-error { border-color: #d88; box-shadow: 0 0 0 1px #f3c7c7 inset; }
  .card.excluded { opacity: .62; }
  body[data-filter="unreviewed"] .card[data-reviewed="true"] { display: none; }
  body[data-filter="included"] .card[data-included="false"] { display: none; }
  .card header { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .card header h3 { margin-right: auto; }
  .badge { display: inline-block; padding: 1px 8px; border-radius: 999px; background: #eef2ff; border: 1px solid #c7d2fe; font-size: 11px; color: #3730a3; }
  .badge.warn { background: #fff7e6; border-color: #f0c36d; color: #8a5a00; }
  .badge.error { background: #ffe9e9; border-color: #e8a0a0; color: #9b1c1c; }
  .previews { display: flex; flex-wrap: wrap; gap: 12px; }
  .previews figure { margin: 0; display: flex; flex-direction: column; gap: 3px; }
  .previews .pair { display: flex; gap: 4px; align-items: flex-start; }
  .previews .pane { display: flex; flex-direction: column; align-items: center; gap: 2px; }
  .previews .pane img { width: 118px; height: 140px; object-fit: contain; background: #f0f0ee; border-radius: 6px; }
  .previews .pane img.still { width: 94px; }
  .previews .pane span { font-size: 10px; color: #777; letter-spacing: .02em; }
  .previews .pane.no-still { justify-content: center; height: 140px; color: #999; }
  .previews figcaption { font-size: 11px; color: #555; }
  .previews figcaption strong { color: #222; font-weight: 600; }
  .empty-note { padding: 14px; border-radius: 8px; background: #faf3e6; border: 1px solid #ecd9b0; color: #6b4e00; font-size: 13px; }
  .empty-note.error { background: #ffecec; border-color: #e8b4b4; color: #8a1c1c; }
  .fields { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
  .fields label { display: flex; align-items: center; gap: 6px; font-size: 12px; color: #444; }
  .fields .name-field, .fields .base-field { flex: 1 1 190px; }
  .fields .lesson-field { flex: 0 1 150px; }
  .fields input[type="text"] { flex: 1; padding: 4px 7px; border: 1px solid #bbb; border-radius: 6px; font: inherit; font-size: 13px; min-width: 90px; }
  .id { font-family: ui-monospace, Consolas, monospace; background: #f3f4f6; border: 1px solid #ddd; border-radius: 5px; padding: 2px 6px; font-size: 12px; letter-spacing: .04em; }
  .chk { display: flex; align-items: center; gap: 6px; font-size: 13px; }
  .variants { border: 1px dashed #ccc; border-radius: 8px; padding: 8px 10px; display: flex; flex-wrap: wrap; gap: 8px 16px; }
  .variants legend { padding: 0 4px; font-size: 12px; color: #555; }
  .variants label { display: flex; align-items: center; gap: 6px; font-size: 12px; }
  .single-variant { font-size: 12px; color: #555; }
  .tags-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
  .field-label { font-size: 12px; color: #444; margin-right: 2px; }
  .chip { padding: 2px 9px; border-radius: 999px; border: 1px solid #ccc; background: #fafafa; font-size: 12px; cursor: pointer; }
  .chip.active { background: #1b1b1a; color: #fff; border-color: #1b1b1a; }
  .tags-row input { flex: 1 1 140px; padding: 4px 7px; border: 1px solid #bbb; border-radius: 6px; font: inherit; font-size: 12px; }
  .note-field { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: #444; }
  .note-field textarea { padding: 6px 8px; border: 1px solid #bbb; border-radius: 6px; font: inherit; font-size: 13px; resize: vertical; }
  .reviewed-chk { font-weight: 600; }
  .issues:empty { display: none; }
  .issue { font-size: 12px; padding: 4px 8px; border-radius: 5px; margin-top: 3px; }
  .issue.error { background: #ffecec; color: #8a1c1c; }
  .issue.warning { background: #fff7e6; color: #7a5200; }
  .problems { position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); width: min(760px, calc(100vw - 40px)); max-height: 60vh; overflow: auto; background: #fff; border: 1px solid #d88; border-radius: 10px; box-shadow: 0 12px 40px rgba(0,0,0,.18); padding: 14px 16px; z-index: 30; }
  .problems-title { font-weight: 700; margin-bottom: 8px; }
  .problems ul { margin: 0 0 10px; padding-left: 20px; font-size: 13px; }
  .problems li { margin: 2px 0; }
  .problems button { padding: 4px 10px; border: 1px solid #bbb; border-radius: 6px; background: #fafafa; cursor: pointer; }
</style>
</head>
<body data-filter="all">
  <div class="topbar">
    <div>
      <h1>${batchId} — review</h1>
      <p class="sub">Generated ${generated} · ${remainingWords.length} words (${addable.length} addable, ${empty.length} empty) · ${variantCount} variants · state saves to this browser automatically</p>
    </div>
    <div class="status" id="status"></div>
  </div>

  <div class="toolbar">
    <button type="button" data-filter="all" class="active">All</button>
    <button type="button" data-filter="unreviewed">Unreviewed</button>
    <button type="button" data-filter="included">Included</button>
    <button type="button" id="export-btn">Export ${batchId}-insertions.json</button>
    <button type="button" id="copy-btn">Copy JSON</button>
  </div>

  <div class="problems" id="problems" hidden></div>
  <main id="cards"></main>

  <script>__HASH_UMD__</script>
  <script>window.__BATCH_PAYLOAD__ = __PAYLOAD_JSON__;</script>
  <script>__CLIENT_JS__</script>
</body>
</html>
`;

  const output = html
    .replace("__HASH_UMD__", () => umd)
    .replace("__PAYLOAD_JSON__", () => payloadJson)
    .replace("__CLIENT_JS__", () => client);

  fs.writeFileSync(outputPath, output, "utf8");

  console.log(`Wrote ${outputPath}`);
  console.log(
    `  ${batchId} · ${remainingWords.length} cards · ${addable.length} addable · ${empty.length} empty · ${variantCount} variants`,
  );
}

try {
  main();
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exit(1);
}
