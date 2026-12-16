import fs from "node:fs";
import path from "node:path";

/**
 * Parse the app's sign data files into entries.
 *
 * The data files are TypeScript, but their shape is regular, so we read them
 * as text rather than importing them (they use the `~` alias and React Router
 * types that Node cannot resolve).
 */
export function loadEntries(dataDir) {
  const entries = [];
  const files = fs
    .readdirSync(dataDir)
    .filter((f) => f.endsWith(".ts"))
    .sort();

  for (const file of files) {
    const src = fs.readFileSync(path.join(dataDir, file), "utf8");
    for (const block of src.split(/\{\s*\n\s*id: generateId/).slice(1)) {
      const name = (block.match(/name:\s*"([^"]+)"/) || [])[1];
      // Prettier breaks longer object calls across lines and adds a trailing
      // comma, so the closing tolerant of `,\n})` is required.
      const images =
        block.match(
          /getImages\(\{\s*name:\s*"([^"]+)"\s*,\s*formatStatic:\s*"([^"]+)"(?:\s*,\s*formatAnimated:\s*"([^"]+)")?\s*,?\s*\}\)/,
        ) || block.match(/getImages\("([^"]+)",\s*"([^"]+)"\)/);
      const link = (block.match(/link:\s*"([^"]+)"/) || [])[1] || "";
      const lesson = (block.match(/lesson:\s*"([^"]+)"/) || [])[1] || "";
      if (!name || !images) continue;

      const [, base, fmt, animatedFmt = "gif"] = images;
      entries.push({ file, name, base, fmt, animatedFmt, link, lesson });
    }
  }

  return entries;
}

/**
 * Group entries by image base.
 *
 * Each base maps to every entry that uses the same image, e.g. Actor (Job) and
 * Actress (Job) both use `actor`. `not_found` is excluded: it is the
 * placeholder base and must not look like an available asset name to the
 * editor's collision checks.
 */
export function loadBases(dataDir) {
  const bases = new Map();

  for (const entry of loadEntries(dataDir)) {
    if (!bases.has(entry.base)) {
      bases.set(entry.base, {
        base: entry.base,
        fmt: entry.fmt,
        animatedFmt: entry.animatedFmt,
        names: [],
        links: [],
        link: entry.link,
      });
    }
    const grouped = bases.get(entry.base);
    grouped.names.push(entry.name);
    grouped.links.push(entry.link);
    if (!grouped.link && entry.link) grouped.link = entry.link;
  }

  bases.delete("not_found");
  return bases;
}
