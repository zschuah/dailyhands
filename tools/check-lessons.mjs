#!/usr/bin/env node
import path from "node:path";

import { REPO_ROOT } from "./lib/batch.mjs";
import { loadEntries } from "./lib/data.mjs";
import { LESSONS, isValidLesson, normaliseLesson } from "./lib/lessons.mjs";

const DATA_DIR = path.join(REPO_ROOT, "app", "data");

function usage() {
  console.log(`Sign bank — validate lesson labels on every entry

Usage: node tools/check-lessons.mjs [--help]

Reads app/data/letter*.ts only (no network, writes nothing) and checks every
entry has a valid lesson label.`);
}

function main() {
  const argv = process.argv.slice(2);
  if (argv.includes("--help") || argv.includes("-h")) {
    usage();
    return;
  }
  if (argv.length) throw new Error(`unknown argument: ${argv[0]}`);

  const entries = loadEntries(DATA_DIR);
  const problems = [];
  const counts = new Map(LESSONS.map((lesson) => [lesson, 0]));

  for (const entry of entries) {
    const lesson = normaliseLesson(entry.lesson);
    if (!entry.lesson) {
      problems.push(`${entry.file}: ${entry.name} — missing lesson`);
    } else if (!isValidLesson(lesson)) {
      problems.push(`${entry.file}: ${entry.name} — invalid lesson "${entry.lesson}"`);
    } else {
      counts.set(lesson, (counts.get(lesson) || 0) + 1);
    }
  }

  console.log(`Entries: ${entries.length}`);
  if (problems.length) {
    console.error(`\n${problems.length} lesson problem(s):`);
    for (const problem of problems) console.error(`  ${problem}`);
  }

  console.log("\nPer lesson:");
  const populated = LESSONS.filter((lesson) => (counts.get(lesson) || 0) > 0);
  const width = Math.max(...populated.map((lesson) => lesson.length), 2);
  for (const lesson of populated) {
    console.log(`  ${lesson.padEnd(width)}  ${counts.get(lesson)}`);
  }

  if (problems.length) {
    console.error("\nFailed: every entry needs a valid lesson label.");
    process.exitCode = 1;
  } else {
    console.log("\nAll entries have a valid lesson label.");
  }
}

try {
  main();
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exit(1);
}
