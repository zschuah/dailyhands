#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { loadBases } from "./lib/data.mjs";
import { fetchText, parseSignPage } from "./lib/site.mjs";
import { teeConsole } from "./lib/log.mjs";
import { writeCsv } from "./lib/manifest.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, "../..");
const DATA_DIR = path.join(REPO_ROOT, "app", "data");
const DEFAULT_SIGN_IMAGES = path.resolve(REPO_ROOT, "..", "sign-images");

const INDEX_URL = "https://blogs.ntu.edu.sg/sgslsignbank/signs-2/";
const WORD_URL = "https://blogs.ntu.edu.sg/sgslsignbank/word/?frm-word=";
const RANGE_START = "able";
const RANGE_END = "movie";

// These site words are deliberately covered by existing entries that point at
// "Foot (Body part)"; adding them would duplicate the sign.
const ALIASES = new Set(["feet (body part)", "foot (unit of measurement)"]);

const TARGET_COLUMNS = [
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

const norm = (value) => value.toLowerCase().replace(/\s+/g, " ").trim();

function decodeHtml(value) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ");
}

function decodeParam(value) {
  const html = decodeHtml(value);
  try {
    return decodeURIComponent(html);
  } catch {
    return html;
  }
}

function parseIndex(html) {
  const words = [];
  for (const match of html.matchAll(
    /<a[^>]+href="[^"]*\/word\?frm-word=([^"]+)"[^>]*>([\s\S]*?)<\/a>/g,
  )) {
    const param = decodeHtml(match[1]).trim();
    const label = decodeHtml(match[2].replace(/<[^>]+>/g, " "))
      .replace(/\s+/g, " ")
      .trim();
    if (param && label) words.push({ label, param });
  }
  return words;
}

function storedParams(bases) {
  const covered = new Set();
  for (const entry of bases.values()) {
    for (const link of entry.links) {
      const match = link.match(/[?&]frm-word=([^&#]+)/);
      if (!match) continue;
      covered.add(norm(decodeParam(match[1])));
    }
  }
  return covered;
}

function usage() {
  console.log(`Phase 3 — targets for the missing signs (Able…Movie)

Usage: node tools/signs/phase3-gaps.mjs [options]

  --sign-images PATH   sign-images folder (default ../../../sign-images)
  --index FILE         Use a saved copy of the index page instead of fetching
  --concurrency N      Parallel word-page workers (default 5)

Writes <sign-images>/phase3-targets.json and phase3-targets.csv.`);
}

function parseArgs(argv) {
  const options = {
    signImages: DEFAULT_SIGN_IMAGES,
    indexPath: null,
    concurrency: 5,
  };

  for (let i = 0; i < argv.length; i++) {
    switch (argv[i]) {
      case "--sign-images":
        options.signImages = path.resolve(argv[++i]);
        break;
      case "--index":
        options.indexPath = path.resolve(argv[++i]);
        break;
      case "--concurrency":
        options.concurrency = Math.max(1, Number(argv[++i]));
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

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const outDir = options.signImages;
  const jsonPath = path.join(outDir, "phase3-targets.json");
  const csvPath = path.join(outDir, "phase3-targets.csv");

  fs.mkdirSync(outDir, { recursive: true });
  console.log(`Log: ${teeConsole(path.join(outDir, "phase3-gaps.log"))}`);

  console.log(
    options.indexPath
      ? `Reading index from ${options.indexPath}`
      : `Fetching index ${INDEX_URL} (this page is slow)…`,
  );
  const indexHtml = options.indexPath
    ? fs.readFileSync(options.indexPath, "utf8")
    : await fetchText(INDEX_URL, { timeout: 90_000, retries: 4 });

  const words = parseIndex(indexHtml);
  const start = words.findIndex((word) => norm(word.label) === RANGE_START);
  const end = words.findIndex(
    (word, index) => index > start && norm(word.label) === RANGE_END,
  );
  if (start < 0 || end < 0) {
    throw new Error(`could not locate the Able…Movie range in the index`);
  }
  const range = words.slice(start, end + 1);

  const bases = loadBases(DATA_DIR);
  const covered = storedParams(bases);

  const seen = new Set();
  const gaps = [];
  for (const word of range) {
    const key = norm(word.param);
    if (seen.has(key) || covered.has(key) || ALIASES.has(key)) continue;
    seen.add(key);
    gaps.push(word);
  }

  console.log(
    `Index: ${words.length} words · range ${range.length} links / ${new Set(range.map((w) => norm(w.param))).size} unique · bank covers ${covered.size} params · gaps ${gaps.length}`,
  );

  const targets = new Array(gaps.length);
  let next = 0;
  let done = 0;
  const startedAt = Date.now();

  async function worker() {
    while (true) {
      const index = next++;
      if (index >= gaps.length) return;
      const word = gaps[index];
      const param = word.param;
      const link = `${WORD_URL}${encodeURIComponent(param)}`;

      try {
        const html = await fetchText(link, {
          timeout: 60_000,
          retries: 4,
        });
        const page = parseSignPage(html);
        targets[index] = {
          word: word.label,
          param,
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
        console.log(`[${++done}/${gaps.length}] ${word.label}: ${status}`);
      } catch (error) {
        targets[index] = {
          word: word.label,
          param,
          link,
          error: error.message,
          empty: false,
          variants: [],
        };
        done++;
        console.log(`[${done}/${gaps.length}] ${word.label}: ERROR ${error.message}`);
      }
    }
  }

  await Promise.all(
    Array.from(
      { length: Math.min(options.concurrency, gaps.length) },
      worker,
    ),
  );

  const payload = {
    generatedAt: new Date().toISOString(),
    indexUrl: options.indexPath ? path.basename(options.indexPath) : INDEX_URL,
    rangeLinks: range.length,
    rangeUniqueParams: new Set(range.map((word) => norm(word.param))).size,
    coveredParams: covered.size,
    aliases: [...ALIASES],
    targets,
  };
  fs.writeFileSync(jsonPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");

  writeCsv(
    csvPath,
    targets.map((target) => ({
      word: target.word,
      param: target.param,
      link: target.link,
      variant_count: target.variants.length,
      variant_labels: target.variants.map((variant) => variant.label).join(" | "),
      gif_urls: target.variants.map((variant) => variant.gif).join(" | "),
      step1_urls: target.variants
        .map((variant) => variant.steps[0] || "")
        .join(" | "),
      status: target.error ? "error" : target.empty ? "empty" : "ok",
      error: target.error || "",
    })),
    TARGET_COLUMNS,
  );

  const addable = targets.filter((target) => !target.empty && !target.error);
  const empty = targets.filter((target) => target.empty);
  const errors = targets.filter((target) => target.error);
  const variantCount = addable.reduce(
    (total, target) => total + target.variants.length,
    0,
  );
  const distribution = {};
  for (const target of addable) {
    const key = String(target.variants.length);
    distribution[key] = (distribution[key] || 0) + 1;
  }
  const multi = addable.filter((target) => target.variants.length > 1);

  console.log("\nSummary");
  console.log(`  targets:   ${targets.length}`);
  console.log(`  addable:   ${addable.length}`);
  console.log(`  empty:     ${empty.length}${empty.length ? ` (${empty.map((t) => t.word).join(", ")})` : ""}`);
  console.log(`  errors:    ${errors.length}`);
  console.log(`  variants:  ${variantCount} (distribution ${JSON.stringify(distribution)})`);
  console.log(`  multi:     ${multi.length}`);
  console.log(`  json:      ${jsonPath}`);
  console.log(`  csv:       ${csvPath}`);
  const elapsed = ((Date.now() - startedAt) / 1000).toFixed(0);
  console.log(`\nDone in ${elapsed}s.`);

  process.exitCode = errors.length ? 1 : 0;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
