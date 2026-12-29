import { useEffect } from "react";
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
  correct: { panel: "bg-secondary text-secondary-content", title: "Correct!" },
  wrong: { panel: "bg-accent text-accent-content", title: "Wrong" },
  finished: { panel: "bg-primary text-primary-content", title: "Finished" },
};

const LearnDrawer = ({ status, word, onNext }: Props) => {
  const isOpen = status !== null;
  const isFinished = status === "finished";
  const style = status ? STYLES[status] : null;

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
          "transition-opacity duration-200 motion-reduce:transition-none",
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
          "shadow-2xl",
          "transition-transform duration-200 ease-out motion-reduce:transition-none",
          isOpen ? "translate-y-0" : "translate-y-full",
          style?.panel,
        )}
      >
        {status && style && (
          <>
            <h2 className="text-center text-3xl font-semibold">{style.title}</h2>
            <p className="text-center">The word is {word.name}.</p>
            <div className="flex space-x-2">
              <button
                type="button"
                className="btn w-40"
                onClick={onNext}
              >
                {isFinished ? "Finish" : "Next"}
              </button>
              {!isFinished && <InfoButton href={word.link} />}
            </div>
          </>
        )}
      </div>
    </>
  );
};

export default LearnDrawer;
