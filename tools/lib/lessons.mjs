import fs from "node:fs";

/**
 * Lesson labels and class-glossary matching shared by the batch tooling.
 *
 * Labels are `L{level}L{lesson}`. L1 lessons run L1L3–L1L11, L2 and L3 run
 * L1–L10. Words absent from the class glossary get an extra-word band per
 * level: L1L99, L2L99, L3L99.
 */

export const LESSONS = [
  ...Array.from({ length: 9 }, (_, i) => `L1L${i + 3}`),
  "L1L99",
  ...Array.from({ length: 10 }, (_, i) => `L2L${i + 1}`),
  "L2L99",
  ...Array.from({ length: 10 }, (_, i) => `L3L${i + 1}`),
  "L3L99",
];

const LESSON_SET = new Set(LESSONS);

export function normaliseLesson(value) {
  return String(value ?? "")
    .trim()
    .toUpperCase();
}

export function isValidLesson(value) {
  return LESSON_SET.has(normaliseLesson(value));
}

/**
 * Same normalisation as `getNormalised` in app/utils/helpers.ts and the review
 * editor: strip parentheticals, hyphens/underscores to spaces, strip
 * punctuation, collapse whitespace, lowercase.
 */
export function normaliseName(text) {
  return String(text ?? "")
    .replace(/\s*\([^)]*\)/g, "")
    .replace(/[-_]/g, " ")
    .replace(/['’.,\/#!$%\^&\*;:{}=`~()]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (char !== "\r") {
      field += char;
    }
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.length > 1 || r[0] !== "");
}

/**
 * Read the class glossary (`glossary.csv`, no header row: priority, lesson,
 * word) and map each normalised word to the earliest lesson it appears in.
 */
export function loadGlossaryLessons(glossaryPath) {
  const text = fs.readFileSync(glossaryPath, "utf8").replace(/^﻿/, "");
  const map = new Map();
  for (const record of parseCsv(text)) {
    const lesson = normaliseLesson(record[1]);
    const word = record[2];
    if (!word || !isValidLesson(lesson)) continue;
    const key = normaliseName(word);
    if (key && !map.has(key)) map.set(key, lesson);
  }
  return map;
}
