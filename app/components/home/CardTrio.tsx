import { useIntersectionObserver } from "@uidotdev/usehooks";
import { useEffect, useMemo, useState } from "react";
import { twMerge } from "tailwind-merge";
import { getUniqueIntegers } from "~/utils/helpers";
import { getUnlockedSigns } from "~/utils/learnSession";
import type { SignProps } from "~/utils/types";
import Card from "~/components/Card";
import InfoButton from "~/components/InfoButton";
import { useAppContext } from "~/context/AppContext";

const generateNewRound = (pool: SignProps[]) => {
  const randomSigns = getUniqueIntegers({ size: pool.length }).map(
    (integer) => pool[integer],
  );
  const answerIndex = Math.floor(Math.random() * randomSigns.length);

  return {
    signs: randomSigns,
    answer: randomSigns[answerIndex],
  };
};

const CardTrio = () => {
  const { setScore, learnedIds } = useAppContext();
  const pool = useMemo(() => getUnlockedSigns(learnedIds), [learnedIds]);
  const [ref, entry] = useIntersectionObserver({ threshold: 0.5 });

  const [currentRound, setCurrentRound] = useState(() =>
    generateNewRound(pool),
  );
  const [selectedId, setSelectedId] = useState("");

  const CARD_LIST = currentRound.signs;
  const answer = currentRound.answer;

  const [isReveal, setIsReveal] = useState(false);
  const [isScored, setIsScored] = useState(false);
  // Tracks animation between rounds
  const [isFadingOut, setIsFadingOut] = useState(false);
  const isIntersecting = entry?.isIntersecting;

  const handleCardClick = (cardId: string) => {
    // If new card selection, expand card and exit early
    if (selectedId !== cardId) {
      setSelectedId(cardId);
      window.scrollTo({
        top: document.body.scrollHeight,
        behavior: "smooth",
      });
      return;
    }

    // Reveal when clicked again
    setIsReveal(true);

    // Scoring only if not scored yet
    if (!isScored) {
      const isCorrect = selectedId === answer.id;
      const points = isCorrect ? 1 : -1;

      setScore((prev) => Math.max(0, prev + points));
      setIsScored(true);
    }
  };

  const handleReset = () => {
    setSelectedId("");
    setIsReveal(false);
  };

  const handleNextClick = (e: React.MouseEvent) => {
    // Prevent handleReset from trigerring
    e.stopPropagation();
    setIsFadingOut(true);

    // Wait for the CSS duration (500ms) to finish
    setTimeout(() => {
      handleReset();
      setCurrentRound(generateNewRound(pool));
      setIsScored(false);
      setIsFadingOut(false);
    }, 500);
  };

  useEffect(() => {
    if (!isIntersecting) {
      handleReset();
    }
  }, [isIntersecting]);

  // Visible if intersecting AND not actively fading out
  const isVisible = isIntersecting && !isFadingOut;

  return (
    <div
      ref={ref}
      className={twMerge(
        "h-full w-full flex flex-col justify-center items-center gap-5",
        "transition duration-500",
        isVisible ? "opacity-100 delay-200" : "opacity-0 delay-0",
      )}
      // onClick={() => handleReset()}
    >
      <div className="text-center">
        <h2 className="text-3xl md:text-5xl text-shadow-lg mb-2">
          {answer.name}
        </h2>
        <p>Which is correct?</p>
      </div>

      <section
        className="flex flex-col gap-4 w-9/10 md:flex-row md:h-2/5 md:w-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {CARD_LIST.map((card) => (
          <Card
            key={card.id}
            data={card}
            isCorrect={card.name === answer.name}
            isReveal={isReveal}
            isSelected={card.id === selectedId}
            handleCardClick={handleCardClick}
          />
        ))}
      </section>

      <div className="space-x-2">
        <InfoButton
          href={CARD_LIST.find((card) => card.id === selectedId)?.link}
          disabled={!isReveal}
        />

        <button
          className="btn btn-primary w-40"
          onClick={handleNextClick}
          disabled={isFadingOut || !isReveal}
        >
          Next
        </button>
      </div>
    </div>
  );
};

export default CardTrio;
