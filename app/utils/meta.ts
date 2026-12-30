const SITE_URL = "https://dailyhands.vercel.app";
const OG_IMAGE = `${SITE_URL}/waving.png`;

type Props = {
  title: string;
  description?: string;
  isHomepage?: boolean;
};

export function createMeta({
  title,
  description = "Practice Singapore Sign Language (SgSL) daily with interactive quizzes.",
  isHomepage = false,
}: Props) {
  const fullTitle = isHomepage
    ? `DailyHands | ${title}`
    : `${title} | DailyHands`;

  return [
    { title: fullTitle },
    { name: "description", content: description },

    // Open Graph
    { property: "og:type", content: "website" },
    { property: "og:url", content: SITE_URL },
    { property: "og:title", content: fullTitle },
    { property: "og:description", content: description },
    { property: "og:image", content: OG_IMAGE },
    { property: "og:image:width", content: "512" },
    { property: "og:image:height", content: "512" },
    { property: "og:image:type", content: "image/png" },

    // Twitter
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: fullTitle },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: OG_IMAGE },
  ];
}
