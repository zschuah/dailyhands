import { useEffect, useMemo, useRef, useState } from "react";
import { preload } from "react-dom";
import { useNavigate } from "react-router";
import { twMerge } from "tailwind-merge";
import Card from "~/components/Card";
import InfoButton from "~/components/InfoButton";
import NavbarIsland from "~/components/NavbarIsland";
import { useAppContext } from "~/context/AppContext";
import { getNormalised, getUniqueIntegers } from "~/utils/helpers";
import { PRACTICE_UNLOCK_COUNT, getUnlockedIds } from "~/utils/learnSession";
import { createMeta } from "~/utils/meta";
import { HARD_MODE_LIST } from "~/utils/signList";
import type { SignProps } from "~/utils/types";
import type { Route } from "./+types/hard-mode";

const generateNewRound = (pool: SignProps[]) => {
  const randomSigns = getUniqueIntegers({
    size: pool.length,
    count: 1,
  }).map((integer) => pool[integer]);

  return {
    sign: randomSigns[0],
    answer: randomSigns[0].name,
  };
};

export function meta({}: Route.MetaArgs) {
  return createMeta({
    title: "Hard Mode",
    description: "You wanted a challenge?",
  });
}

type GameProps = {
  pool: SignProps[];
};

const HardModeGame = ({ pool }: GameProps) => {
  const { setScore } = useAppContext();
  const [currentRound, setCurrentRound] = useState(() =>
    generateNewRound(pool),
  );
  const [inputValue, setInputValue] = useState("");

  const isCorrect =
    getNormalised(inputValue) === getNormalised(currentRound.answer);

  const [isReveal, setIsReveal] = useState(false);
  const [isScored, setIsScored] = useState(false);
  const [isFadingOut, setIsFadingOut] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const nextBtnRef = useRef<HTMLButtonElement>(null);

  // Store the preloaded round here
  const upcomingRoundRef = useRef<ReturnType<typeof generateNewRound> | null>(
    null,
  );

  const handleSubmit = (e: React.SubmitEvent) => {
    e.preventDefault();
    setIsReveal(true);

    // Scoring only if not scored yet
    if (!isScored) {
      const points = isCorrect ? 3 : -1;

      setScore((prev) => Math.max(0, prev + points));
      setIsScored(true);

      // Generate and preload the next round after submit
      const upcomingRound = generateNewRound(pool);
      upcomingRoundRef.current = upcomingRound;
      preload(upcomingRound.sign.images.imageAnimated, { as: "image" });
    }
  };

  const handleNextClick = () => {
    setIsFadingOut(true);
    setIsReveal(false);

    // Wait for the CSS duration (500ms) to finish
    setTimeout(() => {
      // Pull the preloaded round from the ref
      if (upcomingRoundRef.current) {
        setCurrentRound(upcomingRoundRef.current);
      }
      setIsScored(false);
      setIsFadingOut(false);
      setInputValue("");
    }, 500);
  };

  useEffect(() => {
    // Only focus on Desktop
    const isDesktop = window.matchMedia("(min-width: 768px)").matches;
    if (!isDesktop) return;

    if (isScored && nextBtnRef.current) {
      // Focus Next button after submitting
      nextBtnRef.current.focus();
    } else if (!isScored && !isFadingOut && inputRef.current) {
      // Focus Input field for the new round
      inputRef.current.focus();
    }
  }, [isScored, isFadingOut]);

  return (
    <div className="min-h-dvh grid place-items-center bg-base-300">
      <NavbarIsland isScrolled />

      <section
        className={twMerge(
          "flex flex-col items-center gap-4 w-full",
          "transition duration-500",
          isFadingOut ? "opacity-0" : "opacity-100",
        )}
      >
        <div className="text-center">
          <h2 className="text-3xl md:text-5xl text-shadow-lg mb-2">
            Hard Mode
          </h2>
          <p>Type the correct answer</p>
        </div>

        <Card
          data={currentRound.sign}
          isCorrect={isCorrect}
          isReveal={isReveal}
          isSelected
          handleCardClick={() => {}}
          className="w-9/10 h-60 md:h-96 transition-none cursor-auto"
          variant="spinner"
        />

        <form className="join" onSubmit={handleSubmit}>
          <input
            ref={inputRef}
            className={twMerge(
              "input input-primary join-item",
              "disabled:opacity-50",
            )}
            type="text"
            id="user-answer"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            disabled={isScored}
            autoComplete="off"
          />
          <button className="btn btn-primary join-item" disabled={isScored}>
            Submit
          </button>
        </form>

        <div className="space-x-2">
          <InfoButton href={currentRound.sign.link} disabled={!isScored} />

          <button
            ref={nextBtnRef}
            onClick={handleNextClick}
            className="btn btn-secondary w-40"
            disabled={!isScored}
          >
            Next
          </button>
        </div>
      </section>
    </div>
  );
};

export default function HardMode() {
  const { learnedIds } = useAppContext();
  const unlockedIds = useMemo(() => getUnlockedIds(learnedIds), [learnedIds]);
  const pool = useMemo(
    () => HARD_MODE_LIST.filter((sign) => unlockedIds.has(sign.id)),
    [unlockedIds],
  );
  const isLocked =
    unlockedIds.size < PRACTICE_UNLOCK_COUNT || pool.length === 0;

  const navigate = useNavigate();
  useEffect(() => {
    if (isLocked) navigate("/", { replace: true });
  }, [isLocked, navigate]);

  if (isLocked) return null;

  return <HardModeGame pool={pool} />;
}
