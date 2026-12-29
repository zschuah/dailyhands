import { useEffect, useMemo, useState } from "react";
import { PiHandWavingFill } from "react-icons/pi";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { twMerge } from "tailwind-merge";
import Card from "~/components/Card";
import NavbarIsland from "~/components/NavbarIsland";
import LearnDrawer, {
  type LearnDrawerStatus,
} from "~/components/learn/LearnDrawer";
import ProgressLinear from "~/components/learn/ProgressLinear";
import WordMenuCard from "~/components/learn/WordMenuCard";
import { useAppContext } from "~/context/AppContext";
import {
  getLessonPool,
  getOptions,
  getUnitByNumber,
  getUnitSession,
  getUnlockedSet,
  getUpcomingUnit,
  shuffle,
} from "~/utils/learnSession";
import { createMeta } from "~/utils/meta";
import type { SignProps } from "~/utils/types";
import type { Route } from "./+types/learn-unit";

const UNIT_SLUG_PATTERN = /^unit-(\d+)$/;

export function meta({}: Route.MetaArgs) {
  return createMeta({ title: "Learn" });
}

export default function LearnUnit() {
  const { unitSlug } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { learnedIds, setLearnedIds } = useAppContext();

  const slugMatch = UNIT_SLUG_PATTERN.exec(unitSlug ?? "");
  const unit = slugMatch ? getUnitByNumber(Number(slugMatch[1])) : undefined;

  const unlockedIds = useMemo(
    () => new Set(getUnlockedSet(learnedIds).map((sign) => sign.id)),
    [learnedIds],
  );
  const upcomingUnit = useMemo(() => getUpcomingUnit(learnedIds), [learnedIds]);

  const [activeSession, setActiveSession] = useState<SignProps[] | null>(null);
  const [studyList, setStudyList] = useState<SignProps[]>([]);
  const [wrongCount, setWrongCount] = useState(0);
  const [drawerStatus, setDrawerStatus] = useState<LearnDrawerStatus | null>(
    null,
  );
  const [isFadingOut, setIsFadingOut] = useState(false);

  const studyItem = studyList[0];

  const pool = useMemo(
    () => (activeSession !== null && unit ? getLessonPool(unit.lesson) : []),
    [activeSession, unit],
  );

  const options = useMemo(
    () => (studyItem ? getOptions(studyItem, pool) : []),
    [studyItem, pool],
  );

  const handleStart = () => {
    if (!unit) return;
    const session = getUnitSession(unit, learnedIds);
    if (session.length === 0) return;

    setActiveSession(session);
    setStudyList(shuffle(session));
    setWrongCount(0);
    setDrawerStatus(null);
  };

  const handleExit = () => {
    setActiveSession(null);
    setStudyList([]);
    setWrongCount(0);
    setDrawerStatus(null);
    setIsFadingOut(false);
  };

  const handleOptionClick = (option: SignProps) => {
    if (!studyItem || isFadingOut) return;

    if (option.id !== studyItem.id) {
      setDrawerStatus("wrong");
      return;
    }

    setLearnedIds((prev) =>
      prev.includes(studyItem.id) ? prev : [...prev, studyItem.id],
    );
    setDrawerStatus(studyList.length === 1 ? "finished" : "correct");
  };

  const handleNext = () => {
    if (isFadingOut) return;

    if (drawerStatus === "finished") {
      handleExit();
      return;
    }

    if (drawerStatus !== "correct" && drawerStatus !== "wrong") return;

    const nextList =
      drawerStatus === "correct" ? studyList.slice(1) : shuffle(studyList);
    const nextWrongCount = drawerStatus === "correct" ? 0 : wrongCount + 1;

    // Slide the drawer closed while the question block fades out
    setDrawerStatus(null);

    // Shuffle left the same word on top: swap without a fade
    if (nextList[0]?.id === studyItem?.id) {
      setStudyList(nextList);
      setWrongCount(nextWrongCount);
      return;
    }

    setIsFadingOut(true);
    setTimeout(() => {
      setStudyList(nextList);
      setWrongCount(nextWrongCount);
      setIsFadingOut(false);
    }, 500);
  };

  const autoStart = Boolean(
    (location.state as { autoStart?: boolean } | null)?.autoStart,
  );

  const isInvalidUnit = !unit;
  useEffect(() => {
    if (isInvalidUnit) navigate("/learn", { replace: true });
  }, [isInvalidUnit, navigate]);

  const isUpcoming = unit !== undefined && upcomingUnit?.number === unit.number;
  useEffect(() => {
    if (!autoStart || !unit || activeSession !== null) return;
    if (!isUpcoming) return;

    handleStart();
    navigate(location.pathname, { replace: true, state: null });
  }, [
    autoStart,
    unit,
    activeSession,
    isUpcoming,
    learnedIds,
    navigate,
    location.pathname,
  ]);

  if (!unit) return null;

  const session = activeSession ?? [];
  const unlockedCount = unit.words.filter((word) =>
    unlockedIds.has(word.id),
  ).length;
  const isCompleted = unlockedCount === unit.words.length;

  return (
    <div className="relative min-h-dvh bg-base-300">
      <NavbarIsland isScrolled />

      <main className="min-h-dvh flex flex-col items-center gap-4 px-4 pt-28 pb-8">
        {activeSession === null ? (
          <>
            <h1 className="text-4xl md:text-5xl select-none">
              Unit {unit.number}
            </h1>

            {isCompleted && !isUpcoming && (
              <span className="badge badge-secondary">Completed</span>
            )}

            <progress
              className="progress progress-success w-60"
              value={unlockedCount}
              max={unit.words.length}
            />

            <div className="flex items-center gap-2">
              <Link to="/learn" className="btn btn-secondary">
                Back
              </Link>

              {isUpcoming && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleStart}
                >
                  {unlockedCount > 0 ? "Continue" : "Start"}
                </button>
              )}
            </div>

            <WordMenuCard
              title={`${unit.words.length} words`}
              words={unit.words}
              unlockedIds={unlockedIds}
            />
          </>
        ) : (
          studyItem && (
            <>
              <div className="flex flex-col items-center gap-4 w-full animate-[fadeIn_0.5s_ease-in]">
                <div className="flex">
                  {studyList.map((word) => (
                    <PiHandWavingFill key={word.id} className="text-2xl" />
                  ))}
                </div>

                <ProgressLinear
                  current={session.length - studyList.length}
                  total={session.length}
                  wrongCount={wrongCount}
                  isFinished={drawerStatus === "finished"}
                />

                <div
                  className={twMerge(
                    "flex flex-col items-center gap-4 w-full",
                    "transition duration-500",
                    isFadingOut
                      ? "opacity-0 pointer-events-none"
                      : "opacity-100",
                  )}
                >
                  <Card
                    data={studyItem}
                    variant="spinner"
                    isSelected
                    isReveal={false}
                    isCorrect={false}
                    handleCardClick={() => {}}
                    className="w-9/10 h-60 md:h-96 transition-none cursor-auto"
                  />

                  <div className="flex flex-col gap-2">
                    {options.map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        className="btn btn-primary w-60"
                        disabled={isFadingOut}
                        onClick={() => handleOptionClick(option)}
                      >
                        {option.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <LearnDrawer
                status={drawerStatus}
                word={studyItem}
                onNext={handleNext}
              />

              <button
                type="button"
                className={twMerge(
                  "btn btn-ghost transition duration-500",
                  isFadingOut ? "opacity-0 pointer-events-none" : "opacity-100",
                )}
                onClick={handleExit}
              >
                Exit
              </button>
            </>
          )
        )}
      </main>
    </div>
  );
}
