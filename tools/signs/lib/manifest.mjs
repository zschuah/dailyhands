import fs from "node:fs";
import path from "node:path";

export const PHASE1_COLUMNS = [
  "base",
  "entries",
  "site_page",
  "variants",
  "variant_label",
  "match_diff",
  "gif_url",
  "step1_url",
  "steps",
  "gif_bytes",
  "still_ext",
  "declared_fmt",
  "status",
];

export const AMBIGUOUS_COLUMNS = [
  "base",
  "entries",
  "site_page",
  "variants",
  "variant_labels",
  "diffs",
  "step1_urls",
  "local_still",
];

export const ERROR_COLUMNS = ["base", "entries", "site_page", "reason"];

export function readCsv(file) {
  if (!fs.existsSync(file)) return { columns: [], rows: [] };
  const records = parseCsv(fs.readFileSync(file, "utf8"));
  if (!records.length) return { columns: [], rows: [] };
  const columns = records[0];
  const rows = records.slice(1).map((record) =>
    Object.fromEntries(columns.map((column, i) => [column, record[i] ?? ""])),
  );
  return { columns, rows };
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

function escapeField(value) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

export function writeCsv(file, rows, columns) {
  const allColumns = [...columns];
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      if (!allColumns.includes(key)) allColumns.push(key);
    }
  }
  const lines = [allColumns.map(escapeField).join(",")];
  for (const row of rows) {
    lines.push(allColumns.map((column) => escapeField(row[column])).join(","));
  }
  const temp = `${file}.tmp`;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(temp, `${lines.join("\n")}\n`, "utf8");
  fs.renameSync(temp, file);
}

export function mergeRows(existingRows, newRows) {
  const byBase = new Map(existingRows.map((row) => [row.base, row]));
  for (const row of newRows) {
    const previous = byBase.get(row.base) || {};
    byBase.set(row.base, { ...previous, ...row });
  }
  return [...byBase.values()].sort((a, b) =>
    String(a.base).localeCompare(String(b.base)),
  );
}
