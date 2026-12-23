import { useWindowScroll } from "@uidotdev/usehooks";
import { useState } from "react";
import { PiArrowFatLinesDownFill } from "react-icons/pi";
import { twMerge } from "tailwind-merge";
import CardTrio from "~/components/home/CardTrio";
import HomeButtons, { type HoveredButton } from "~/components/home/HomeButtons";
import HomeSketch from "~/components/home/HomeSketch";
import NavbarIsland from "~/components/NavbarIsland";
import { createMeta } from "~/utils/meta";
import type { SketchFigure } from "~/utils/roughjs/specs";
import type { Route } from "./+types/home";

export function meta({}: Route.MetaArgs) {
  return createMeta({
    title: "Singapore Sign Language (SgSL) Practice",
    isHomepage: true,
  });
}

const getFigure = (hovered: HoveredButton): SketchFigure =>
  hovered === "learn"
    ? "cap"
    : hovered === "practice"
      ? "barbell"
      : hovered === "bank"
        ? "bank"
        : "hand";

export default function Home() {
  const [{ y }] = useWindowScroll();
  const currentY = y ?? 0;
  const isScrolled = currentY > 100;
  const [hovered, setHovered] = useState<HoveredButton>(null);

  return (
    <>
      {/* Welcome Section */}
      <section
        className={twMerge(
          "min-h-screen grid place-items-center relative",
          "bg-zinc-300",
        )}
      >
        <NavbarIsland isScrolled={isScrolled} />

        <div className="-mt-20 md:mt-0">
          <div
            className={twMerge(
              "text-center flex flex-col items-center bg-zinc-200 p-8",
              "rounded-3xl animate-[fadeIn_0.5s_ease-in]",
            )}
          >
            <HomeSketch figure={getFigure(hovered)} />
            <p>Welcome! Welcome!</p>
            <HomeButtons onHover={setHovered} />
          </div>
        </div>

        <div className="absolute bottom-20 md:bottom-4 flex flex-col items-center animate-bounce select-none">
          <p>Scroll down to practice!</p>
          <PiArrowFatLinesDownFill className="text-3xl" />
        </div>
      </section>

      {/* Game Section */}
      <section
        className={twMerge(
          "min-h-dvh grid place-items-center",
          "bg-linear-to-b from-zinc-300 to-orange-300",
        )}
      >
        <CardTrio />
      </section>
    </>
  );
}
