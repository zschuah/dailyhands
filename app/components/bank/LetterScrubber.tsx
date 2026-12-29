import { useRef, useState } from "react";
import { twMerge } from "tailwind-merge";

type Props = {
  letters: string[];
};

const LANDING_OFFSET = 100;
const BUBBLE_HALF = 36;
// Gap between the finger and the bottom of the bubble, in px.
const BUBBLE_GAP = 48;
// Bubble height (h-14 = 56px) plus the gap, plus a small top margin.
const BUBBLE_TOP_SPACE = 56 + BUBBLE_GAP + 8;

const LetterScrubber = ({ letters }: Props) => {
  const barRef = useRef<HTMLDivElement>(null);
  const lastLetterRef = useRef<string | null>(null);

  const [scrub, setScrub] = useState<{
    letter: string;
    x: number;
    y: number;
  } | null>(null);

  const scrollToLetter = (letter: string) => {
    const target = document.getElementById(`letter-${letter}`);
    if (!target) return;

    const top =
      target.getBoundingClientRect().top + window.scrollY - LANDING_OFFSET;

    window.scrollTo({ top: Math.max(0, top), behavior: "instant" });
  };

  const update = (clientX: number, clientY: number) => {
    const rect = barRef.current?.getBoundingClientRect();
    if (!rect) return;

    const index = Math.min(
      letters.length - 1,
      Math.max(
        0,
        Math.floor(((clientY - rect.top) / rect.height) * letters.length),
      ),
    );
    const letter = letters[index];

    setScrub({
      letter,
      x: Math.min(
        Math.max(clientX, BUBBLE_HALF),
        window.innerWidth - BUBBLE_HALF,
      ),
      y: Math.min(
        Math.max(clientY, BUBBLE_TOP_SPACE),
        window.innerHeight - 8,
      ),
    });

    if (lastLetterRef.current !== letter) {
      lastLetterRef.current = letter;
      scrollToLetter(letter);
    }
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    update(event.clientX, event.clientY);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    update(event.clientX, event.clientY);
  };

  const handlePointerEnd = () => {
    lastLetterRef.current = null;
    setScrub(null);
  };

  if (letters.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      onContextMenu={(event) => event.preventDefault()}
      className={twMerge(
        "fixed inset-y-0 right-8 z-30 flex items-center",
        "touch-none select-none md:hidden",
      )}
    >
      {scrub && (
        <div
          style={{ left: scrub.x, top: scrub.y - BUBBLE_GAP }}
          className={twMerge(
            "fixed -translate-x-1/2 -translate-y-full",
            "pointer-events-none flex h-14 w-14 items-center justify-center",
            "rounded-2xl bg-neutral/90",
            "text-3xl font-bold text-neutral-content",
          )}
        >
          {scrub.letter.toUpperCase()}
        </div>
      )}

      <div
        ref={barRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onLostPointerCapture={handlePointerEnd}
        className="flex flex-col items-center gap-px rounded-full bg-base-200/85 px-1 py-2"
      >
        {letters.map((letter) => (
          <span
            key={letter}
            className={twMerge(
              "flex h-5 w-5 items-center justify-center rounded-full",
              "text-[10px] font-semibold leading-none text-base-content/60",
              scrub?.letter === letter && "bg-neutral text-neutral-content",
            )}
          >
            {letter.toUpperCase()}
          </span>
        ))}
      </div>
    </div>
  );
};

export default LetterScrubber;
