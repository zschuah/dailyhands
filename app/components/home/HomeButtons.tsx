import type { PointerEvent } from "react";
import { PiBarbell, PiGraduationCap } from "react-icons/pi";

export type HoveredButton = "learn" | "practice" | null;

type Props = {
  onHover: (button: HoveredButton) => void;
};

const buttonClass = "btn h-auto w-full gap-2 px-4 py-3";

const HomeButtons = ({ onHover }: Props) => {
  const handlePointerEnter =
    (button: Exclude<HoveredButton, null>) =>
    (event: PointerEvent<HTMLButtonElement>) => {
      if (event.pointerType === "mouse") onHover(button);
    };

  const handlePointerLeave = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === "mouse") onHover(null);
  };

  const handlePractice = () => {
    onHover(null);
    window.scrollTo({
      top: document.body.scrollHeight,
      behavior: "smooth",
    });
  };

  return (
    <div className="mt-4 grid w-full grid-cols-2 gap-3">
      <button
        type="button"
        className={`btn btn-primary ${buttonClass}`}
        onPointerEnter={handlePointerEnter("learn")}
        onPointerLeave={handlePointerLeave}
      >
        <PiGraduationCap className="size-6 shrink-0" aria-hidden="true" />
        <span className="text-lg font-semibold">Learn</span>
      </button>
      <button
        type="button"
        className={`btn btn-secondary ${buttonClass}`}
        onPointerEnter={handlePointerEnter("practice")}
        onPointerLeave={handlePointerLeave}
        onClick={handlePractice}
      >
        <PiBarbell className="size-6 shrink-0" aria-hidden="true" />
        <span className="text-lg font-semibold">Practice</span>
      </button>
    </div>
  );
};

export default HomeButtons;
