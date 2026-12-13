import fs from "node:fs";
import path from "node:path";

/**
 * Parse the app's sign data files into unique image bases.
 *
 * The data files are TypeScript, but their shape is regular, so we read them
 * as text rather than importing them (they use the `~` alias and React Router
 * types that Node cannot resolve).
 *
 * Each base maps to every entry that uses the same image, e.g. Actor (Job) and
 * Actress (Job) both use `actor`. The first entry's stored link is the page we
 * fetch; display names are never used to locate a page.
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
      if (!name || !images) continue;

      const [, base, fmt, animatedFmt = "gif"] = images;
      entries.push({ file, name, base, fmt, animatedFmt, link });
    }
  }

  return entries;
}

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
        special: null,
      });
    }
    const grouped = bases.get(entry.base);
    grouped.names.push(entry.name);
    grouped.links.push(entry.link);
    if (!grouped.link && entry.link) grouped.link = entry.link;
  }

  // A shared base generally sources from its first entry's page. The exception
  // is Malay + Malaysia (Place), which share one sign: the chosen image is the
  // Malaysia (Place) sign (pixel-verified against the local still), not the
  // two-variant Malay page.
  const malaysia = bases.get("malaysia");
  if (malaysia) {
    malaysia.link =
      "https://blogs.ntu.edu.sg/sgslsignbank/word/?frm-word=Malaysia%20(Place)";
  }

  // Last's assets were never downloaded; it uses the placeholder base. Phase 1
  // now sources it from the live page. The chosen variant is LAST_b.
  bases.delete("not_found");
  bases.set("last", {
    base: "last",
    fmt: "png",
    names: ["Last"],
    links: ["https://blogs.ntu.edu.sg/sgslsignbank/word/?frm-word=Last"],
    link: "https://blogs.ntu.edu.sg/sgslsignbank/word/?frm-word=Last",
    special: "last",
  });

  return bases;
}

export function sortedBases(bases) {
  return [...bases.values()].sort((a, b) => a.base.localeCompare(b.base));
}
