# Static RoughJS brand assets + OG image fix

Date: 2026-12-30
Status: **Agreed, not implemented.**

Problem: `public/favicon.ico` and `public/waving.png` still use the animated
emoji art; replace them with static renders of the RoughJS hand sketch
(`HAND_SKETCH` / `roughWave.ts`). WhatsApp isn't showing the OG image: the file
is only 48.6 KB at 512×512 (well within limits), so the likely cause is
`og:image` being the relative `"/waving.png"` in `app/utils/meta.ts` — link
preview crawlers need an absolute URL.

## Decisions

- **OG metadata**: add `SITE_URL = "https://dailyhands.vercel.app"` (constant,
  no env var); in `createMeta` emit `og:image` as
  `${SITE_URL}/waving.png`, `og:url` = `${SITE_URL}`, plus `og:image:width`
  (512), `og:image:height` (512), `og:image:type` (`image/png`), and
  `twitter:card` = `summary_large_image` (with matching title/description/image
  if desired). Mention WhatsApp cache: may need re-sharing / query cache-bust.
- **`public/favicon.ico`**: single-size **32×32** ICO, cream rounded-square
  background (app card/base-200 colour) with the static rough hand sketch
  centered. Filename unchanged, no `<link>` change needed.
- **`public/waving.png`**: **512×512** PNG, solid cream background (no
  transparency), static rough hand sketch centered — same role/size as the
  existing file.
- **Generation is one-off**: produce the two files with a throwaway script
  (roughjs generator + flat path extraction + `sharp` from devDependencies),
  write public assets, delete the script; no `tools/` generator or npm script
  kept.
- No version bump requested for this change.

## Notes

- Rendering approach: roughjs generator drawables → flatten ops to SVG paths
  (same flattening as `reveal.ts`) + SVG `<clipPath>` for fills → rasterise
  with `sharp` (32×32 and 512×512); build the ICO container from the 32px PNG.
- Expected files: `public/favicon.ico`, `public/waving.png`,
  `app/utils/meta.ts` (and maybe `app/utils/constants.ts` if `SITE_URL` lives
  there). Leave changes unstaged.
