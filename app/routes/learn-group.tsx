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
  LEARN_TOPICS_PATH,
  LEARN_UNITS_PATH,
  getGroupSession,
  getLearnedCount,
  getOptions,
  getTopicByTag,
  getUnitByNumber,
  getUpcomingUnit,
  shuffle,
  type Group,
} from "~/utils/learnSession";
import { createMeta } from "~/utils/meta";
import { DAILY_GOAL_CORRECT } from "~/utils/streak";
import type { SignProps } from "~/utils/types";
import type { Route } from "./+types/learn-group";

export function meta({}: Route.MetaArgs) {
  return createMeta({ title: "Learn" });
}

type ResolvedGroup = {
  kind: "unit" | "topic";
  group: Group;
  title: string;
  backTo: string;
};

export default function LearnGroup() {
  const { type, value } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { learnedIds, setLearnedIds, advanceDailyGoal } = useAppContext();

  const resolved = useMemo<ResolvedGroup | null>(() => {
    if (type === "topic") {
      const topic = getTopicByTag(value ?? "");
      return topic
        ? {
            kind: "topic",
            group: topic,
            title: topic.name,
            backTo: LEARN_TOPICS_PATH,
          }
        : null;
    }

    if (type === "unit" && value && /^\d+$/.test(value)) {
      const unit = getUnitByNumber(Number(value));
      return unit
        ? {
            kind: "unit",
            group: unit,
            title: `Unit ${unit.number}`,
            backTo: LEARN_UNITS_PATH,
          }
        : null;
    }

    return null;
  }, [type, value]);

  const learnedIdSet = useMemo(() => new Set(learnedIds), [learnedIds]);
  const upcomingUnit = useMemo(() => getUpcomingUnit(learnedIds), [learnedIds]);

  const [activeSession, setActiveSession] = useState<SignProps[] | null>(null);
  const [studyList, setStudyList] = useState<SignProps[]>([]);
  const [wrongCount, setWrongCount] = useState(0);
  const [drawerStatus, setDrawerStatus] = useState<LearnDrawerStatus | null>(
    null,
  );
  const [isFadingOut, setIsFadingOut] = useState(false);

  const studyItem = studyList[0];

  const options = useMemo(
    () =>
      studyItem && resolved
        ? getOptions(studyItem, resolved.group.words)
        : [],
    [studyItem, resolved],
  );

  const handleStart = () => {
    if (!resolved) return;
    const session = getGroupSession(resolved.group, learnedIds);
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
      advanceDailyGoal(DAILY_GOAL_CORRECT);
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

  const isInvalidGroup = !resolved;
  useEffect(() => {
    if (!isInvalidGroup) return;
    navigate(type === "topic" ? LEARN_TOPICS_PATH : LEARN_UNITS_PATH, {
      replace: true,
    });
  }, [isInvalidGroup, navigate, type]);

  const isUpcoming =
    resolved?.kind === "unit" && resolved.group === upcomingUnit;
  useEffect(() => {
    if (!autoStart || !resolved || activeSession !== null) return;
    if (!isUpcoming) return;

    handleStart();
    navigate(location.pathname, { replace: true, state: null });
  }, [
    autoStart,
    resolved,
    activeSession,
    isUpcoming,
    learnedIds,
    navigate,
    location.pathname,
  ]);

  if (!resolved) return null;

  const { group, title, backTo } = resolved;
  const learnedCount = getLearnedCount(group, learnedIdSet);
  const isCompleted = learnedCount === group.words.length;

  return (
    <div className="relative min-h-dvh bg-base-300">
      <NavbarIsland isScrolled />

      <main className="min-h-dvh flex flex-col items-center gap-4 px-4 pt-28 pb-8">
        {activeSession === null ? (
          <>
            <h1 className="text-4xl md:text-5xl select-none">{title}</h1>

            {isCompleted && (
              <span className="badge badge-success">Completed</span>
            )}

            {!isCompleted && (
              <progress
                className="progress progress-success w-60"
                value={learnedCount}
                max={group.words.length}
              />
            )}

            <div className="flex items-center gap-2">
              <Link to={backTo} className="btn btn-secondary">
                Back
              </Link>

              {!isCompleted && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleStart}
                >
                  {learnedCount > 0 ? "Continue" : "Start"}
                </button>
              )}
            </div>

            <WordMenuCard
              title={`${group.words.length} words`}
              words={group.words}
              learnedIds={learnedIdSet}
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
                  current={activeSession.length - studyList.length}
                  total={activeSession.length}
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
