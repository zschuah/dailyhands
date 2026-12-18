#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

import {
  DEFAULT_SIGN_IMAGES,
  REPO_ROOT,
  batchPaths,
  clearDir,
  resolveBatchId,
} from "./lib/batch.mjs";
import { loadEntries } from "./lib/data.mjs";
import { resolveEntries } from "./lib/entries.mjs";
import { isValidLesson, normaliseLesson } from "./lib/lessons.mjs";
import { teeConsole } from "./lib/log.mjs";
import { readCsv } from "./lib/manifest.mjs";

const DATA_DIR = path.join(REPO_ROOT, "app", "data");
const INDEX_FILE = path.join(DATA_DIR, "index.ts");

const BLOCK_RE = /(  \{\n    id: generateId\("[^"]+"\),[\s\S]*?\n  \},\n)/g;

function usage() {
  console.log(`Sign bank — insert reviewed entries into app/data

Usage: node tools/insert-signs.mjs --batch ID [options]

  --batch ID           Batch record id (e.g. letterM, letterM2, missing)
  --letter X           Shorthand for --batch letterX
  --insertions FILE    Override <records>/insertions.json
  --sign-images PATH   sign-images folder (default ../sign-images)
  --allow-outside-letter Permit entries outside the batch letter
  --dry-run            Print the insertion plan without writing

Requires <records>/manifest.csv for own cards (run signs:build first). Creates
app/data/letter<X>.ts and its index export when missing.`);
}

function parseArgs(argv) {
  const options = {
    batch: null,
    letter: null,
    insertionsPath: null,
    signImages: DEFAULT_SIGN_IMAGES,
    allowOutsideLetter: false,
    dryRun: false,
  };
  for (let i = 0; i < argv.length; i++) {
    switch (argv[i]) {
      case "--batch":
        options.batch = argv[++i];
        break;
      case "--letter":
        options.letter = argv[++i];
        break;
      case "--insertions":
        options.insertionsPath = path.resolve(argv[++i]);
        break;
      case "--sign-images":
        options.signImages = path.resolve(argv[++i]);
        break;
      case "--allow-outside-letter":
        options.allowOutsideLetter = true;
        break;
      case "--dry-run":
        options.dryRun = true;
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

const compareNames = (a, b) =>
  a.toLowerCase().localeCompare(b.toLowerCase(), "en", { sensitivity: "base" });

function renderEntry(entry) {
  const lines = ["  {"];
  lines.push(`    id: generateId(${JSON.stringify(entry.name)}),`);
  lines.push(`    name: ${JSON.stringify(entry.name)},`);
  lines.push(`    lesson: ${JSON.stringify(entry.lesson)},`);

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

function fileHeader(file) {
  const name = file.replace(/\.ts$/, "");
  return `import { generateId, getImages } from "~/utils/helpers";
import type { SignProps } from "~/utils/types";

export const ${name}: SignProps[] = [
`;
}

const FILE_SUFFIX = "];\n";

function parseFile(filePath) {
  const raw = fs.readFileSync(filePath, "utf8");
  const eol = raw.includes("\r\n") ? "\r\n" : "\n";
  const text = raw.replace(/\r\n/g, "\n");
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
  return { prefix, suffix, blocks, eol };
}

function insertInto(blocks, entry) {
  const newBlock = renderEntry(entry);
  const index = blocks.findIndex((block) => compareNames(block.name, entry.name) > 0);
  const position = index === -1 ? blocks.length : index;
  blocks.splice(position, 0, { name: entry.name, text: newBlock, inserted: true });
  return position;
}

function ensureExport(file) {
  const name = file.replace(/\.ts$/, "");
  const line = `export { ${name} } from "./${name}";`;
  const source = fs.readFileSync(INDEX_FILE, "utf8");
  if (source.includes(line)) return false;

  const lines = source.split("\n");
  const exportRe = /^export \{ (letter[A-Z]) \} from "\.\/letter[A-Z]";$/;
  const newLetter = name.replace(/^letter/, "");
  let insertAt = -1;
  for (let index = 0; index < lines.length; index++) {
    const match = lines[index].match(exportRe);
    if (match && match[1].replace(/^letter/, "") > newLetter) {
      insertAt = index;
      break;
    }
  }
  if (insertAt === -1) {
    while (lines.length && lines[lines.length - 1] === "") lines.pop();
    lines.push(line, "");
  } else {
    lines.splice(insertAt, 0, line);
  }
  fs.writeFileSync(INDEX_FILE, `${lines.join("\n")}`, "utf8");
  return true;
}

/**
 * Replace `batches-preview/` with the chosen own entries' source GIF and Step 1
 * still, renamed to lowercase base names (`<base>.gif`, `<base>_1.<ext>`), so
 * the folder is ready to move into the raw archive. Aliases and unchosen
 * variants are dropped. Skips quietly if the preview folder is already gone.
 */
function stageRawPreviewFiles({ entries, paths, log = console.log }) {
  const own = entries.filter((entry) => entry.kind === "own");
  if (!own.length || !fs.existsSync(paths.previewDir)) return;

  const previewManifestPath = path.join(paths.recordsDir, "preview-manifest.json");
  const previewManifest = fs.existsSync(previewManifestPath)
    ? JSON.parse(fs.readFileSync(previewManifestPath, "utf8"))
    : { variants: {} };

  const files = [];
  for (const entry of own) {
    const preview = previewManifest.variants?.[entry.variant] || {};
    const gifFile = preview.gifFile || entry.gifFile;
    const gifStem = path.basename(gifFile, path.extname(gifFile));
    const stillExt = preview.stillExt || entry.formatStatic;
    const stillFile = preview.stillFile || `${gifStem}_1.${stillExt}`;
    const gifSrc = path.join(paths.previewDir, gifFile);
    const stillSrc = path.join(paths.previewDir, stillFile);
    if (!fs.existsSync(gifSrc) || !fs.existsSync(stillSrc)) {
      log(
        `Raw preview: skipped (source missing for ${entry.name}: ${gifFile} / ${stillFile})`,
      );
      return;
    }
    files.push({
      gifSrc,
      gifName: `${entry.base}.gif`,
      stillSrc,
      stillName: `${entry.base}_1.${stillExt}`,
    });
  }

  const tempDir = path.join(path.dirname(paths.previewDir), ".preview-tidy-tmp");
  fs.rmSync(tempDir, { recursive: true, force: true });
  fs.mkdirSync(tempDir, { recursive: true });
  for (const file of files) {
    fs.copyFileSync(file.gifSrc, path.join(tempDir, file.gifName));
    fs.copyFileSync(file.stillSrc, path.join(tempDir, file.stillName));
  }
  const removed = clearDir(paths.previewDir);
  for (const name of fs.readdirSync(tempDir)) {
    fs.copyFileSync(path.join(tempDir, name), path.join(paths.previewDir, name));
  }
  fs.rmSync(tempDir, { recursive: true, force: true });
  log(
    `Raw preview: ${files.length} own entr${files.length === 1 ? "y" : "ies"} staged as ` +
      `${files.map((file) => file.gifName).join(", ")} (removed ${removed} other file(s))`,
  );
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const batchId = resolveBatchId(options);
  if (!batchId) throw new Error("pass --batch ID or --letter X");

  const paths = batchPaths(options.signImages, batchId);
  const jsonPath =
    options.insertionsPath || path.join(paths.recordsDir, "insertions.json");
  const manifestCsv = path.join(paths.recordsDir, "manifest.csv");

  if (!fs.existsSync(jsonPath)) {
    throw new Error(`insertions not found: ${jsonPath}`);
  }

  const payload = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  if (payload.batch && payload.batch !== batchId) {
    throw new Error(`insertions belong to ${payload.batch}, not ${batchId}`);
  }

  const included = payload.cards.filter((card) => card.include);
  const ownCards = included.filter(
    (card) => !card.placeholder && !card.aliasOf,
  );
  const buildRows = fs.existsSync(manifestCsv)
    ? readCsv(manifestCsv).rows
    : null;
  if (ownCards.length && !buildRows) {
    throw new Error(
      `missing build manifest: ${manifestCsv} (run signs:build first)`,
    );
  }

  const { entries, problems } = resolveEntries({
    cards: payload.cards,
    buildRows,
    dataEntries: loadEntries(DATA_DIR),
    assetsDir: paths.assetsDir,
    checkFiles: false,
  });

  if (problems.length) {
    console.error(`Cannot insert — ${problems.length} problem(s):`);
    for (const problem of problems) console.error(`  ${problem}`);
    process.exitCode = 1;
    return;
  }

  const lessonProblems = [];
  for (const entry of entries) {
    const lesson = normaliseLesson(entry.lesson);
    if (!isValidLesson(lesson)) {
      lessonProblems.push(
        `${entry.name}: ${entry.lesson ? `invalid lesson "${entry.lesson}"` : "missing lesson"} (expected L1L3–L1L11, L2L1–L2L10, L3L1–L3L10, or LxL99)`,
      );
    } else {
      entry.lesson = lesson;
    }
  }
  if (lessonProblems.length) {
    console.error(`Cannot insert — ${lessonProblems.length} lesson problem(s):`);
    for (const problem of lessonProblems) console.error(`  ${problem}`);
    process.exitCode = 1;
    return;
  }

  const letterMatch = batchId.match(/^(?:\d{6}-)?letter([a-z])/i);
  if (letterMatch && !options.allowOutsideLetter) {
    const letter = letterMatch[1].toLowerCase();
    const outside = entries.filter(
      (entry) =>
        String(entry.word || entry.name).charAt(0).toLowerCase() !== letter,
    );
    if (outside.length) {
      console.error(
        `Cannot insert — ${outside.length} entr${outside.length === 1 ? "y is" : "ies are"} outside ${batchId}:`,
      );
      for (const entry of outside) console.error(`  ${entry.name}`);
      console.error("Pass --allow-outside-letter only if this is deliberate.");
      process.exitCode = 1;
      return;
    }
  }

  if (!options.dryRun) {
    fs.mkdirSync(paths.recordsDir, { recursive: true });
    console.log(`Log: ${teeConsole(path.join(paths.recordsDir, "insert.log"))}`);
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
    const isNewFile = !fs.existsSync(filePath);
    const { prefix, suffix, blocks, eol = "\n" } = isNewFile
      ? { prefix: fileHeader(file), suffix: FILE_SUFFIX, blocks: [] }
      : parseFile(filePath);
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
      fs.writeFileSync(
        filePath,
        eol === "\r\n" ? output.replace(/\n/g, "\r\n") : output,
        "utf8",
      );
      if (isNewFile && ensureExport(file)) {
        console.log(`${file}: created file and added the index export`);
      } else if (isNewFile) {
        console.log(`${file}: created file`);
      }
    }
  }

  console.log(`\n${options.dryRun ? "[dry-run] " : ""}inserted ${totalInserted} entries into ${byFile.size} files.`);
  console.log("\nApply the ID sets manually in app/utils/signList.ts:");
  for (const entry of entries) {
    if (entry.placeholder) {
      console.log(`  PROBLEM_IDS  "${entry.id}"  // ${entry.name}`);
    }
    if (entry.excludeHardMode) {
      console.log(`  EXCLUDED_IDS "${entry.id}"  // ${entry.name} (defer to ${entry.deferTo})`);
    }
  }

  if (!options.dryRun) {
    stageRawPreviewFiles({ entries, paths });
    const after = loadEntries(DATA_DIR);
    const params = new Set();
    for (const entry of after) {
      let param;
      try {
        param = new URL(entry.link).searchParams.get("frm-word");
      } catch {
        continue;
      }
      if (param) params.add(param.toLowerCase().replace(/\s+/g, " ").trim());
    }
    console.log(`\nData now: ${after.length} entries, ${params.size} unique link params.`);
    console.log("Next: npm run typecheck");
  }
}

try {
  main();
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exit(1);
}
