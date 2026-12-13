#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { readCsv } from "./lib/manifest.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, "../..");
const DATA_DIR = path.join(REPO_ROOT, "app", "data");
const DEFAULT_SIGN_IMAGES = path.resolve(REPO_ROOT, "..", "sign-images");
const KEEP_GIF_UNDER = 2 * 1024 * 1024; // 2 MiB

// Last used the placeholder base before its assets existed.
const BASE_ALIASES = { not_found: "last" };

function parseArgs(argv) {
  const options = { dryRun: false, signImages: DEFAULT_SIGN_IMAGES };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--dry-run") options.dryRun = true;
    else if (argv[i] === "--sign-images") {
      options.signImages = path.resolve(argv[++i]);
    } else if (argv[i] === "--help" || argv[i] === "-h") {
      console.log(`Usage: node tools/signs/apply-data.mjs [--dry-run] [--sign-images PATH]

Rewrites every getImages(...) call into the options-object form:
  getImages({ name, formatStatic, formatAnimated })

Still formats come from the manifest corrections; formatAnimated is
"webp" when the source GIF is over 2 MiB, otherwise omitted (defaults
to "gif"). Idempotent.`);
      process.exit(0);
    } else {
      throw new Error(`unknown argument: ${argv[i]}`);
    }
  }
  return options;
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const manifestPath = path.join(options.signImages, "manifest.csv");
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`manifest not found: ${manifestPath}`);
  }

  const { rows } = readCsv(manifestPath);
  const byBase = new Map(rows.map((row) => [row.base, row]));
  const stillFormat = new Map(
    rows
      .filter((row) => row.still_ext && row.declared_fmt && row.still_ext !== row.declared_fmt)
      .map((row) => [row.base, row.still_ext]),
  );
  const animatedFormat = new Map(
    rows.map((row) => [
      row.base,
      Number(row.gif_bytes || 0) > KEEP_GIF_UNDER ? "webp" : "gif",
    ]),
  );

  function buildCall(base, currentStatic) {
    const target = BASE_ALIASES[base] ?? base;
    const entry = byBase.get(target);
    if (!entry) return null;

    const formatStatic = stillFormat.get(target) ?? currentStatic;
    const animated = animatedFormat.get(target) ?? "gif";
    const stillCorrected = formatStatic !== currentStatic;

    const call =
      animated === "webp"
        ? `getImages({ name: "${target}", formatStatic: "${formatStatic}", formatAnimated: "webp" })`
        : `getImages({ name: "${target}", formatStatic: "${formatStatic}" })`;

    return { call, animated, stillCorrected, base: target };
  }

  const stats = {
    matched: 0,
    converted: 0,
    updated: 0,
    webp: 0,
    gif: 0,
    stillCorrected: 0,
  };
  const report = [];

  const files = fs
    .readdirSync(DATA_DIR)
    .filter((file) => file.endsWith(".ts"))
    .sort();

  for (const file of files) {
    const filePath = path.join(DATA_DIR, file);
    let source = fs.readFileSync(filePath, "utf8");
    const original = source;
    let converted = 0;
    let updated = 0;

    // Positional calls: getImages("base", "fmt") or the 3-argument variant.
    source = source.replace(
      /getImages\(\s*"([^"]+)"\s*,\s*"([^"]+)"\s*(?:,\s*"([^"]+)"\s*)?\)/g,
      (match, base, format) => {
        const built = buildCall(base, format);
        if (!built) return match;
        stats.matched++;
        converted++;
        if (built.animated === "webp") stats.webp++;
        else stats.gif++;
        if (built.stillCorrected) stats.stillCorrected++;
        return built.call;
      },
    );

    // Object calls: update if the manifest says the formats changed.
    source = source.replace(
      /getImages\(\{\s*name:\s*"([^"]+)"\s*,\s*formatStatic:\s*"([^"]+)"\s*(?:,\s*formatAnimated:\s*"([^"]+)"\s*)?\}\)/g,
      (match, base, format) => {
        const built = buildCall(base, format);
        if (!built) return match;
        stats.matched++;
        if (built.call === match) return match;
        updated++;
        if (built.stillCorrected) stats.stillCorrected++;
        return built.call;
      },
    );

    if (source !== original && !options.dryRun) {
      const temp = `${filePath}.tmp`;
      fs.writeFileSync(temp, source, "utf8");
      fs.renameSync(temp, filePath);
    }
    if (converted || updated) {
      report.push({ file, converted, updated });
    }
    stats.converted += converted;
    stats.updated += updated;
  }

  if (!report.length) {
    console.log("No changes needed — data already matches the manifest.");
  } else {
    console.log(`${options.dryRun ? "[dry-run] " : ""}Data sync:`);
    for (const item of report) {
      console.log(
        `  ${item.file}: ${item.converted} converted, ${item.updated} updated`,
      );
    }
  }

  console.log(
    `  totals: ${stats.converted + stats.updated} changed (${stats.converted} converted, ${stats.updated} updated; ${stats.webp} WebP, ${stats.gif} GIF; ${stats.stillCorrected} still-format corrections)`,
  );

  if (stats.matched === 0) {
    console.warn("[warn] no getImages calls matched the expected patterns.");
  }
}

main();
