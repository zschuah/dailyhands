import { useEffect, useRef } from "react";
import { twMerge } from "tailwind-merge";
import InfoButton from "~/components/InfoButton";
import type { SignProps } from "~/utils/types";

export type LearnDrawerStatus = "correct" | "wrong" | "finished";

type Props = {
  status: LearnDrawerStatus | null;
  word: SignProps;
  onNext: () => void;
};

const STYLES: Record<LearnDrawerStatus, { panel: string; title: string }> = {
  correct: { panel: "bg-success text-success-content", title: "Correct!" },
  wrong: { panel: "bg-error text-error-content", title: "That is incorrect." },
  finished: {
    panel: "bg-secondary text-secondary-content",
    title: "Congratulations! You have completed the lesson.",
  },
};

const LearnDrawer = ({ status, word, onNext }: Props) => {
  const isOpen = status !== null;

  // Keep the last shown content/colors while the panel slides closed
  const lastShownRef = useRef<{
    status: LearnDrawerStatus;
    word: SignProps;
  } | null>(null);
  if (status) lastShownRef.current = { status, word };
  const snapshot = status ? { status, word } : lastShownRef.current;
  const isFinished = snapshot?.status === "finished";
  const style = snapshot ? STYLES[snapshot.status] : null;

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onNext();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onNext]);

  return (
    <>
      <div
        aria-hidden="true"
        onClick={isOpen ? onNext : undefined}
        className={twMerge(
          "fixed inset-0 z-40 bg-black/20",
          "transition-opacity duration-300",
          isOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={style?.title}
        inert={!isOpen}
        className={twMerge(
          "fixed inset-x-0 bottom-0 z-50 h-60 p-5",
          "flex flex-col items-center gap-2",
          "transition-transform duration-300",
          isOpen ? "translate-y-0" : "translate-y-full",
          style?.panel,
        )}
      >
        {snapshot && style && (
          <>
            <h2 className="text-center text-3xl font-semibold">
              {style.title}
            </h2>
            <p className="text-center">The word is {snapshot.word.name}.</p>
            <div className="flex space-x-2">
              <InfoButton href={snapshot.word.link} />
              <button type="button" className="btn w-40" onClick={onNext}>
                {isFinished ? "Finish" : "Next"}
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
};

export default LearnDrawer;
