#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { loadEntries } from "./lib/data.mjs";
import { resolveEntries } from "./lib/phase4.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, "../..");
const DATA_DIR = path.join(REPO_ROOT, "app", "data");
const DEFAULT_SIGN_IMAGES = path.resolve(REPO_ROOT, "..", "sign-images");

const INPUT = "phase3-insertions.json";
const PREVIEW_MANIFEST = "phase3-preview/manifest.json";

const BLOCK_RE = /(  \{\n    id: generateId\("[^"]+"\),[\s\S]*?\n  \},\n)/g;

function parseArgs(argv) {
  const options = { signImages: DEFAULT_SIGN_IMAGES, dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--sign-images") options.signImages = path.resolve(argv[++i]);
    else if (argv[i] === "--dry-run") options.dryRun = true;
    else if (argv[i] === "--help" || argv[i] === "-h") {
      console.log(`Usage: node tools/signs/phase4-insert.mjs [options]

  --sign-images PATH   sign-images folder (default ../../../sign-images)
  --dry-run            Print the insertion plan without writing

Inserts the reviewed entries into app/data/letter*.ts and reports the
PROBLEM_IDS/EXCLUDED_IDS additions needed.`);
      process.exit(0);
    } else throw new Error(`unknown argument: ${argv[i]}`);
  }
  return options;
}

const compareNames = (a, b) =>
  a.toLowerCase().localeCompare(b.toLowerCase(), "en", { sensitivity: "base" });

function renderEntry(entry) {
  const lines = ["  {"];
  lines.push(`    id: generateId(${JSON.stringify(entry.name)}),`);
  lines.push(`    name: ${JSON.stringify(entry.name)},`);

  const properties = [
    `name: ${JSON.stringify(entry.base)}`,
    `formatStatic: ${JSON.stringify(entry.formatStatic)}`,
  ];
  if (entry.formatAnimated && entry.formatAnimated !== "gif") {
    properties.push(`formatAnimated: ${JSON.stringify(entry.formatAnimated)}`);
  }

  const inline = `    images: getImages({ ${properties.join(", ")} }),`;
  if (inline.length <= 80) {
    lines.push(inline);
  } else {
    lines.push("    images: getImages({");
    for (const property of properties) lines.push(`      ${property},`);
    lines.push("    }),");
  }

  lines.push(`    link: ${JSON.stringify(entry.link)},`);
  if (entry.tags && entry.tags.length) {
    lines.push(`    tags: [${entry.tags.map((tag) => JSON.stringify(tag)).join(", ")}],`);
  }
  lines.push("  },");
  return `${lines.join("\n")}\n`;
}

function parseFile(filePath) {
  const text = fs.readFileSync(filePath, "utf8");
  const blocks = [];
  for (const match of text.matchAll(BLOCK_RE)) {
    const block = match[1];
    const name = (block.match(/name:\s*"([^"]+)"/) || [])[1];
    blocks.push({ name, text: block, start: match.index });
  }
  if (!blocks.length) throw new Error(`no entry blocks found in ${filePath}`);
  const prefix = text.slice(0, blocks[0].start);
  const last = blocks[blocks.length - 1];
  const suffix = text.slice(last.start + last.text.length);
  return { prefix, suffix, blocks };
}

function insertInto(blocks, entry) {
  const newBlock = renderEntry(entry);
  const index = blocks.findIndex((block) => compareNames(block.name, entry.name) > 0);
  const target = index === -1 ? blocks.length : index;
  blocks.splice(target, 0, { name: entry.name, text: newBlock, inserted: true });
  return target;
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const signImages = options.signImages;
  const jsonPath = path.join(signImages, INPUT);
  const manifestPath = path.join(signImages, PREVIEW_MANIFEST);

  const { cards } = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  const preview = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const { entries, problems } = resolveEntries({
    cards,
    previewVariants: preview.variants,
    dataEntries: loadEntries(DATA_DIR),
    signImages,
  });

  if (problems.length) {
    console.error(`Cannot insert — ${problems.length} problem(s):`);
    for (const problem of problems) console.error(`  ${problem}`);
    process.exitCode = 1;
    return;
  }

  const byFile = new Map();
  for (const entry of entries) {
    const letter = entry.name.charAt(0).toLowerCase();
    if (!/^[a-z]$/.test(letter)) {
      throw new Error(`${entry.name}: cannot choose a letter file`);
    }
    const file = `letter${letter.toUpperCase()}.ts`;
    if (!byFile.has(file)) byFile.set(file, []);
    byFile.get(file).push(entry);
  }

  let totalInserted = 0;
  for (const [file, fileEntries] of [...byFile.entries()].sort()) {
    const filePath = path.join(DATA_DIR, file);
    if (!fs.existsSync(filePath)) throw new Error(`missing ${filePath}`);
    const { prefix, suffix, blocks } = parseFile(filePath);
    const sorted = fileEntries.slice().sort((a, b) => compareNames(a.name, b.name));

    for (const entry of sorted) {
      const index = insertInto(blocks, entry);
      const before = blocks[index - 1]?.name || "(start)";
      const after = blocks[index + 1]?.name || "(end)";
      console.log(`${file}: ${entry.name} → after ${before}, before ${after}`);
      totalInserted++;
    }

    if (!options.dryRun) {
      const output = prefix + blocks.map((block) => block.text).join("") + suffix;
      fs.writeFileSync(filePath, output, "utf8");
    }
  }

  console.log(`\n${options.dryRun ? "[dry-run] " : ""}inserted ${totalInserted} entries into ${byFile.size} files.`);
  console.log(`\nApply the ID sets manually in app/utils/signList.ts:`);
  for (const entry of entries) {
    if (entry.placeholder) {
      console.log(`  PROBLEM_IDS  "${entry.id}"  // ${entry.name}`);
    }
    if (entry.excludeHardMode) {
      console.log(`  EXCLUDED_IDS "${entry.id}"  // ${entry.name} (defer to ${entry.deferTo})`);
    }
  }

  if (!options.dryRun) {
    const after = loadEntries(DATA_DIR);
    const params = new Set();
    for (const entry of after) {
      const match = entry.link.match(/[?&]frm-word=([^&#]+)/);
      if (match) {
        params.add(decodeURIComponent(match[1]).toLowerCase().replace(/\s+/g, " ").trim());
      }
    }
    console.log(`\nData now: ${after.length} entries, ${params.size} unique link params.`);
  }
}

main();
