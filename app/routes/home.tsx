import { useWindowScroll } from "@uidotdev/usehooks";
import { useMemo, useState } from "react";
import { PiArrowFatLinesDownFill } from "react-icons/pi";
import { twMerge } from "tailwind-merge";
import CardTrio from "~/components/home/CardTrio";
import HomeButtons, { type ButtonId } from "~/components/home/HomeButtons";
import HomeSketch from "~/components/home/HomeSketch";
import PracticeLocked from "~/components/home/PracticeLocked";
import NavbarIsland from "~/components/NavbarIsland";
import { useAppContext } from "~/context/AppContext";
import { PRACTICE_UNLOCK_COUNT, getUnlockedIds } from "~/utils/learnSession";
import { createMeta } from "~/utils/meta";
import type { SketchFigure } from "~/utils/roughjs/specs";
import type { Route } from "./+types/home";

export function meta({}: Route.MetaArgs) {
  return createMeta({
    title: "Singapore Sign Language (SgSL) Practice",
    isHomepage: true,
  });
}

const getFigure = (armed: ButtonId | null): SketchFigure =>
  armed === "learn"
    ? "cap"
    : armed === "practice"
      ? "barbell"
      : armed === "bank"
        ? "bank"
        : "hand";

const ARMED_TEXT: Record<ButtonId, string> = {
  learn: "Unlock more SgSL signs",
  bank: "View all SgSL signs",
  practice: "Practice unlocked signs",
};

export default function Home() {
  const [{ y }] = useWindowScroll();
  const currentY = y ?? 0;
  const isScrolled = currentY > 100;
  const [armed, setArmed] = useState<ButtonId | null>(null);
  const { learnedIds } = useAppContext();
  const unlockedCount = useMemo(
    () => getUnlockedIds(learnedIds).size,
    [learnedIds],
  );
  const isPracticeLocked = unlockedCount < PRACTICE_UNLOCK_COUNT;

  return (
    <>
      {/* Welcome Section */}
      <section
        className={twMerge(
          "min-h-screen grid place-items-center relative",
          "bg-base-300",
        )}
      >
        <NavbarIsland
          isScrolled={isScrolled}
          onLogoClick={() => setArmed(null)}
        />

        <div className="-mt-20 md:mt-0">
          <div
            className={twMerge(
              "text-center flex flex-col items-center bg-base-200 p-8",
              "rounded-3xl animate-[fadeIn_0.5s_ease-in]",
            )}
          >
            <HomeSketch figure={getFigure(armed)} />
            <p className="min-h-6" aria-live="polite">
              {armed ? ARMED_TEXT[armed] : "Welcome! Welcome!"}
            </p>
            <HomeButtons
              armed={armed}
              onArm={setArmed}
              onDisarm={() => setArmed(null)}
            />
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
          "bg-base-300",
        )}
      >
        {isPracticeLocked ? (
          <PracticeLocked unlockedCount={unlockedCount} />
        ) : (
          <CardTrio />
        )}
      </section>
    </>
  );
}
