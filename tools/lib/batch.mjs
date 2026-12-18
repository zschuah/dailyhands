import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));

export const REPO_ROOT = path.resolve(HERE, "../..");
export const DEFAULT_SIGN_IMAGES = path.resolve(REPO_ROOT, "..", "sign-images");

/** Local date as `YYMMDD`, e.g. 261216. */
export function dateStamp(date = new Date()) {
  const yy = String(date.getFullYear()).slice(-2);
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yy}${mm}${dd}`;
}

/**
 * Batch ids are stored with a `YYMMDD-` date prefix, e.g. `261216-letterM` or
 * `261216-missing`. An id that already starts with the prefix is kept as is.
 */
export function withDateBatchId(id, date = new Date()) {
  return /^\d{6}-/.test(id) ? id : `${dateStamp(date)}-${id}`;
}

/** `m` → `261216-letterM`; the only batch-id shape for letter work. */
export function batchIdFromLetter(letter, date = new Date()) {
  const value = String(letter ?? "").trim();
  if (!/^[a-z]$/i.test(value)) {
    throw new Error(`--letter must be a single letter, got "${letter}"`);
  }
  return withDateBatchId(`letter${value.toUpperCase()}`, date);
}

/**
 * `--batch` is an explicit label (e.g. `letterM2`, `missing`, or the full dated
 * id `261216-letterM`); `--letter` is shorthand for the standard id. Both get
 * today's `YYMMDD-` prefix unless the id already carries one. A batch id is
 * never guessed from file contents.
 */
export function resolveBatchId({ batch, letter }) {
  if (batch) return withDateBatchId(batch);
  if (letter) return batchIdFromLetter(letter);
  return null;
}

export function batchPaths(signImages, batchId) {
  return {
    recordsDir: path.join(signImages, "batches", batchId),
    previewDir: path.join(signImages, "batches-preview"),
    uploadDir: path.join(signImages, "batches-upload"),
    assetsDir: path.join(signImages, "batches", "assets"),
    scratchFile: path.join(signImages, ".scratch.json"),
  };
}

export function readScratch(signImages) {
  const file = path.join(signImages, ".scratch.json");
  try {
    const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
    return { preview: parsed.preview || null, upload: parsed.upload || null };
  } catch {
    return { preview: null, upload: null };
  }
}

function writeScratch(signImages, scratch) {
  const file = path.join(signImages, ".scratch.json");
  fs.writeFileSync(
    file,
    `${JSON.stringify({ preview: scratch.preview, upload: scratch.upload }, null, 2)}\n`,
    "utf8",
  );
}

/** Remove every child of a directory, keeping the directory itself. */
export function clearDir(dir) {
  if (!fs.existsSync(dir)) return 0;
  let count = 0;
  for (const entry of fs.readdirSync(dir)) {
    fs.rmSync(path.join(dir, entry), { recursive: true, force: true });
    count++;
  }
  return count;
}

/**
 * Make a scratch folder belong to `batchId`. A different owner means the
 * previous batch is done (its upload has either happened or can be rebuilt),
 * so the folder is emptied. Re-runs of the same batch reuse their files.
 */
export function claimScratch(signImages, kind, batchId) {
  const dir =
    kind === "preview"
      ? path.join(signImages, "batches-preview")
      : path.join(signImages, "batches-upload");
  const scratch = readScratch(signImages);
  const previous = scratch[kind];
  fs.mkdirSync(dir, { recursive: true });
  if (previous !== batchId) {
    const removed = clearDir(dir);
    if (removed || previous) {
      console.log(
        `Scratch ${kind}: cleared ${removed} entr${removed === 1 ? "y" : "ies"}` +
          (previous ? ` from ${previous}` : "") +
          ` for ${batchId}.`,
      );
    }
    scratch[kind] = batchId;
    writeScratch(signImages, scratch);
  }
  return dir;
}

/** Start a new batch: both scratch folders become empty and unowned. */
export function resetScratch(signImages) {
  clearDir(path.join(signImages, "batches-preview"));
  clearDir(path.join(signImages, "batches-upload"));
  fs.mkdirSync(path.join(signImages, "batches-preview"), { recursive: true });
  fs.mkdirSync(path.join(signImages, "batches-upload"), { recursive: true });
  writeScratch(signImages, { preview: null, upload: null });
}

/** POSIX-style relative path for use in generated HTML. */
export function relativeUrl(fromDir, toDir) {
  return path.relative(fromDir, toDir).split(path.sep).join("/");
}
