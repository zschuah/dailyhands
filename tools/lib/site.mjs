export const USER_AGENT =
  "dailyhands-signs/1.0 (personal SgSL practice app)";

export const INDEX_URL = "https://blogs.ntu.edu.sg/sgslsignbank/signs-2/";

export const WORD_URL =
  "https://blogs.ntu.edu.sg/sgslsignbank/word/?frm-word=";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function fetchText(url, { timeout = 30_000, retries = 3 } = {}) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { "user-agent": USER_AGENT, accept: "text/html,*/*" },
        redirect: "follow",
        signal: AbortSignal.timeout(timeout),
      });
      if (!res.ok) {
        const err = new Error(`HTTP ${res.status}`);
        // 429 and 5xx are worth retrying; other 4xx are not.
        if (res.status !== 429 && res.status < 500) err.retryable = false;
        throw err;
      }
      return await res.text();
    } catch (error) {
      lastError = error;
      if (error.retryable === false) break;
      if (attempt < retries) {
        await sleep(600 * 2 ** attempt + Math.random() * 300);
      }
    }
  }
  throw new Error(`fetch ${url}: ${lastError?.message || lastError}`);
}

function attr(tag, name) {
  const match = tag.match(new RegExp(`\\b${name}\\s*=\\s*"([^"]*)"`, "i"));
  return match ? match[1] : "";
}

function decodeHtml(value) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ");
}

/** Normalised form used to compare site words and stored link params. */
export function normaliseParam(value) {
  return String(value).toLowerCase().replace(/\s+/g, " ").trim();
}

/**
 * Extract the site index (every word link, in site order) from the index page.
 *
 * The index has one anchor per word: `/word?frm-word=<param>`. Labels can
 * differ from stored display names, so callers must key on `param`, never the
 * label. Duplicate words exist (e.g. Candle); callers dedupe by `param`.
 */
export function parseIndex(html) {
  const words = [];
  for (const match of html.matchAll(
    /<a[^>]+href="[^"]*\/word\?frm-word=([^"]+)"[^>]*>([\s\S]*?)<\/a>/g,
  )) {
    const param = decodeHtml(match[1]).trim();
    const label = decodeHtml(match[2].replace(/<[^>]+>/g, " "))
      .replace(/\s+/g, " ")
      .trim();
    if (param && label) words.push({ label, param });
  }
  return words;
}

/**
 * Extract variants from a sign-bank word page.
 *
 * Every variant has:
 *  - one GIF (<img class="w-100 img-fluid mb-2" alt="<LABEL>-demo" src="…">)
 *  - one "Units of Sign" list (<ul urls="step1, step2, …">)
 *
 * The Step <img> tags are injected client-side (`src="${url}"`), so the real
 * URLs are read from the `urls` attribute instead of the rendered images.
 * Variants and URL lists appear in the same document order; counts must match.
 */
export function parseSignPage(html) {
  const gifs = [];
  for (const match of html.matchAll(/<img\b[^>]*>/gi)) {
    const tag = match[0];
    const className = attr(tag, "class");
    if (!/\bimg-fluid\b/.test(className) || !/\bw-100\b/.test(className)) {
      continue;
    }
    const gif = decodeHtml(attr(tag, "src")).trim();
    const label = decodeHtml(attr(tag, "alt"))
      .trim()
      .replace(/-demo$/i, "");
    if (gif) gifs.push({ gif, label, pos: match.index ?? 0 });
  }

  const stepLists = [];
  for (const match of html.matchAll(/<ul\b[^>]*>/gi)) {
    const urls = attr(match[0], "urls");
    if (!urls) continue;
    const steps = decodeHtml(urls)
      .split(",")
      .map((step) => step.trim())
      .filter(Boolean);
    if (steps.length) {
      stepLists.push({ steps, pos: match.index ?? 0 });
    }
  }

  if (gifs.length === 0) return { empty: true, variants: [] };

  // A variant's "Units of Sign" list belongs to that variant only if it appears
  // after the variant's GIF and before the next variant's GIF. Some variants
  // have an empty Units section (e.g. Awake's first, Drink's first), so a
  // missing list is legitimate and yields `steps: []`.
  return {
    empty: false,
    variants: gifs.map((gif, index) => {
      const nextGifPos = gifs[index + 1]?.pos ?? Number.POSITIVE_INFINITY;
      const list = stepLists.find(
        (candidate) => candidate.pos > gif.pos && candidate.pos < nextGifPos,
      );
      return {
        label: gif.label,
        gif: gif.gif,
        steps: list ? list.steps : [],
      };
    }),
  };
}
