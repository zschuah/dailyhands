import sharp from "sharp";

import { USER_AGENT } from "./site.mjs";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function downloadBuffer(
  url,
  { timeout = 60_000, retries = 3 } = {},
) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { "user-agent": USER_AGENT },
        redirect: "follow",
        signal: AbortSignal.timeout(timeout),
      });
      if (!res.ok) {
        const err = new Error(`HTTP ${res.status} for ${url}`);
        if (res.status !== 429 && res.status < 500) err.retryable = false;
        throw err;
      }
      const contentType = (res.headers.get("content-type") || "").toLowerCase();
      const buffer = Buffer.from(await res.arrayBuffer());
      if (!buffer.length) throw new Error(`empty body for ${url}`);
      return { buffer, contentType };
    } catch (error) {
      lastError = error;
      if (error.retryable === false) break;
      if (attempt < retries) {
        await sleep(600 * 2 ** attempt + Math.random() * 300);
      }
    }
  }
  throw new Error(`download ${url}: ${lastError?.message || lastError}`);
}

export function extFrom(contentType, url) {
  if (contentType.includes("image/jpeg")) return "jpg";
  if (contentType.includes("image/png")) return "png";
  if (contentType.includes("image/webp")) return "webp";
  if (contentType.includes("image/gif")) return "gif";
  const match = url.split("?")[0].match(/\.([a-z0-9]+)$/i);
  return match ? match[1].toLowerCase() : "bin";
}

async function normalise(input) {
  return sharp(input)
    .flatten({ background: "#000" })
    .resize(200, 200, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 1 },
    })
    .removeAlpha()
    .raw()
    .toBuffer();
}

/**
 * Mean absolute per-channel difference (0–255) between a local still and a
 * downloaded still. Both are flattened onto black, scaled to 200×200 with
 * letterboxing, and compared as raw RGB. Identical images score ≈0; different
 * variants score well above the match threshold.
 */
export async function diffImages(localPath, remoteBuffer) {
  const [local, remote] = await Promise.all([
    normalise(localPath),
    normalise(remoteBuffer),
  ]);
  if (local.length !== remote.length) {
    throw new Error("normalised image sizes differ");
  }
  let sum = 0;
  for (let i = 0; i < local.length; i++) {
    sum += Math.abs(local[i] - remote[i]);
  }
  return +(sum / local.length).toFixed(2);
}
