#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

import { downloadBuffer } from "./lib/images.mjs";
import { readCsv } from "./lib/manifest.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, "../..");
const SIGN_IMAGES = path.resolve(REPO_ROOT, "..", "sign-images");

const PANEL_HEIGHT = 240;
const LABEL_HEIGHT = 36;
const GAP = 14;
const MARGIN = 14;

function parseDiffs(value) {
  const map = new Map();
  if (!value) return map;
  for (const part of value.split(" | ")) {
    const match = part.match(/^(.*?):\s*([\d.]+)$/);
    if (match) map.set(match[1].trim(), match[2]);
  }
  return map;
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function labelSvg(width, text) {
  const safe = escapeXml(text);
  return Buffer.from(
    `<svg width="${width}" height="${LABEL_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
      <text x="2" y="22" font-family="Arial, Helvetica, sans-serif" font-size="13" fill="#111">${safe}</text>
    </svg>`,
  );
}

function placeholderPanel(width) {
  return Buffer.from(
    `<svg width="${width}" height="${PANEL_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${width}" height="${PANEL_HEIGHT}" fill="#f1f1f1" stroke="#cccccc"/>
      <text x="${width / 2}" y="${PANEL_HEIGHT / 2}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="14" fill="#777">no Step image</text>
    </svg>`,
  );
}

async function buildSheet(row) {
  const variantLabels = row.variant_labels
    .split(" | ")
    .map((label) => label.trim())
    .filter(Boolean);
  const stepUrls = row.step1_urls
    .split(" | ")
    .map((url) => url.trim())
    .filter(Boolean);
  const diffs = parseDiffs(row.diffs);

  const panels = [];

  // Existing still the user already captured for this sign.
  const localText = `YOURS (${path.basename(row.local_still)})`;
  const local = await sharp(row.local_still)
    .resize({ height: PANEL_HEIGHT, fit: "inside" })
    .png()
    .toBuffer({ resolveWithObject: true });
  panels.push({ image: local.data, width: local.info.width, label: localText });

  for (let i = 0; i < variantLabels.length; i++) {
    const rawLabel = variantLabels[i];
    const hasSteps = !/\(no Step images\)/i.test(rawLabel);
    const label = rawLabel.replace(/\s*\(no Step images\)/i, "");
    const diff = diffs.get(label);
    const caption = diff !== undefined ? `${label} — diff ${diff}` : label;

    if (!hasSteps) {
      panels.push({ image: null, width: 220, label: `${label} — no Step image` });
      continue;
    }

    const url = stepUrls[i];
    const { buffer } = await downloadBuffer(url);
    const resized = await sharp(buffer)
      .resize({ height: PANEL_HEIGHT, fit: "inside" })
      .png()
      .toBuffer({ resolveWithObject: true });
    panels.push({ image: resized.data, width: resized.info.width, label: caption });
  }

  const totalWidth =
    MARGIN * 2 + panels.reduce((sum, panel) => sum + panel.width, 0) +
    GAP * (panels.length - 1);
  const totalHeight = MARGIN * 2 + PANEL_HEIGHT + LABEL_HEIGHT;

  const composites = [];
  const footer = [];
  let x = MARGIN;
  for (const panel of panels) {
    composites.push({
      input: panel.image ?? placeholderPanel(panel.width),
      left: x,
      top: MARGIN,
    });
    footer.push({ input: labelSvg(panel.width, panel.label), left: x, top: MARGIN + PANEL_HEIGHT });
    x += panel.width + GAP;
  }
  composites.push(...footer);

  const outDir = path.join(SIGN_IMAGES, "phase1-review");
  fs.mkdirSync(outDir, { recursive: true });
  const outFile = path.join(outDir, `${row.base}.png`);
  await sharp({
    create: {
      width: totalWidth,
      height: totalHeight,
      channels: 3,
      background: "#ffffff",
    },
  })
    .composite(composites)
    .png()
    .toFile(outFile);
  return outFile;
}

async function main() {
  const input = process.argv[2]
    ? path.resolve(process.argv[2])
    : path.join(SIGN_IMAGES, "phase1-ambiguous.csv");
  if (!fs.existsSync(input)) throw new Error(`input CSV not found: ${input}`);

  const { rows } = readCsv(input);
  console.log(`Building ${rows.length} review sheet(s) from ${input}`);
  for (const row of rows) {
    const file = await buildSheet(row);
    console.log(`  ${row.base}: ${file}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
