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
    { property: "og:title", content: fullTitle },
    { property: "og:description", content: description },
    { property: "og:image", content: "/waving.png" },
  ];
}
