export const USER_AGENT =
  "dailyhands-signs/1.0 (personal SgSL practice app)";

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
