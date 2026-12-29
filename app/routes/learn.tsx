import { useEffect, useMemo, useState } from "react";
import { PiHandWavingFill } from "react-icons/pi";
import { Link, useNavigate } from "react-router";
import { twMerge } from "tailwind-merge";
import Card from "~/components/Card";
import NavbarIslandLogo from "~/components/NavbarIslandLogo";
import LearnDrawer, {
  type LearnDrawerStatus,
} from "~/components/learn/LearnDrawer";
import ProgressLinear from "~/components/learn/ProgressLinear";
import WordMenuCard from "~/components/learn/WordMenuCard";
import { useAppContext } from "~/context/AppContext";
import {
  getLearnSession,
  getLessonPool,
  getOptions,
  hasUnlearnt,
  shuffle,
} from "~/utils/learnSession";
import { safeJsonStringify } from "~/utils/helpers";
import { createMeta } from "~/utils/meta";
import type { SignProps } from "~/utils/types";
import type { Route } from "./+types/learn";

export function meta({}: Route.MetaArgs) {
  return createMeta({ title: "Learn" });
}

export default function Learn() {
  const navigate = useNavigate();
  const { learnedIds, setLearnedIds } = useAppContext();

  const previewSession = useMemo(
    () => getLearnSession(learnedIds),
    [learnedIds],
  );
  const [activeSession, setActiveSession] = useState<SignProps[] | null>(null);
  const session = activeSession ?? previewSession;

  const pool = useMemo(
    () => (activeSession?.[0] ? getLessonPool(activeSession[0].lesson) : []),
    [activeSession],
  );

  const [studyList, setStudyList] = useState<SignProps[]>([]);
  const [sessionLearntIds, setSessionLearntIds] = useState<string[]>([]);
  const [wrongCount, setWrongCount] = useState(0);
  const [drawerStatus, setDrawerStatus] = useState<LearnDrawerStatus | null>(
    null,
  );
  const [isFadingOut, setIsFadingOut] = useState(false);

  const [isLogoResting, setIsLogoResting] = useState(false);
  const [isContentVisible, setIsContentVisible] = useState(false);

  const studyItem = studyList[0];

  const options = useMemo(
    () => (studyItem ? getOptions(studyItem, pool) : []),
    [studyItem, pool],
  );

  const handleStart = () => {
    setActiveSession(previewSession);
    setStudyList(shuffle(previewSession));
    setSessionLearntIds([]);
    setWrongCount(0);
    setDrawerStatus(null);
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
    const nextRecent = [...sessionLearntIds, studyItem.id];
    setSessionLearntIds(nextRecent);
    localStorage.setItem("recentlyLearnt", safeJsonStringify(nextRecent));

    setDrawerStatus(studyList.length === 1 ? "finished" : "correct");
  };

  const handleNext = () => {
    if (isFadingOut) return;

    if (drawerStatus === "finished") {
      navigate("/dashboard");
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

  // Only redirect from the preview; a session in progress (incl. its final
  // word) still gets to finish and reach the dashboard.
  const shouldRedirect = !hasUnlearnt(learnedIds) && activeSession === null;
  useEffect(() => {
    if (shouldRedirect) navigate("/", { replace: true });
  }, [shouldRedirect, navigate]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setIsLogoResting(true));
    const timeout = setTimeout(() => setIsContentVisible(true), 700);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timeout);
    };
  }, []);

  if (shouldRedirect) return null;

  return (
    <div className="relative min-h-dvh bg-base-300">
      <NavbarIslandLogo
        className={twMerge(
          "absolute left-1/2 -translate-x-1/2 z-30",
          "text-5xl md:text-7xl",
          "transition-all duration-700",
          isLogoResting
            ? "top-6"
            : "top-[45vh] mt-5 translate-y-[-530%] md:translate-y-[-330%]",
        )}
      />

      <main
        className={twMerge(
          "min-h-dvh flex flex-col items-center gap-4 px-4 pt-28 pb-8",
          isContentVisible
            ? "animate-[fadeIn_0.5s_ease-in]"
            : "opacity-0 pointer-events-none",
        )}
      >
        {activeSession === null ? (
          <>
            <p className="text-base-content/60">
              Progress is saved on this device only.
            </p>
            <WordMenuCard
              title={`You'll learn these ${session.length} words`}
              words={session}
            />
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleStart}
            >
              Start
            </button>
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
                    isFadingOut ? "opacity-0 pointer-events-none" : "opacity-100",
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
            </>
          )
        )}

        <Link
          to="/"
          className={twMerge(
            "btn btn-ghost transition duration-500",
            isFadingOut ? "opacity-0 pointer-events-none" : "opacity-100",
          )}
        >
          Exit
        </Link>
      </main>
    </div>
  );
}
