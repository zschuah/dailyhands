import type { PointerEvent } from "react";
import { PiBankFill, PiBarbell, PiGraduationCap } from "react-icons/pi";
import { Link } from "react-router";
import { useAppContext } from "~/context/AppContext";
import { hasUnlearnt } from "~/utils/learnSession";

export type HoveredButton = "learn" | "practice" | "bank" | null;

type Props = {
  onHover: (button: HoveredButton) => void;
};

const buttonClass = "btn h-auto w-full gap-2 px-3 py-2";

const HomeButtons = ({ onHover }: Props) => {
  const { learnedIds } = useAppContext();
  const canLearn = hasUnlearnt(learnedIds);

  const handlePointerEnter =
    (button: Exclude<HoveredButton, null>) =>
    (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType === "mouse") onHover(button);
    };

  const handlePointerLeave = (event: PointerEvent<HTMLElement>) => {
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
    <div className="mt-2 grid w-full grid-cols-2 gap-2">
      {canLearn ? (
        <Link
          to="/learn"
          className={`btn btn-primary ${buttonClass}`}
          onPointerEnter={handlePointerEnter("learn")}
          onPointerLeave={handlePointerLeave}
          onClick={() => onHover(null)}
        >
          <PiGraduationCap className="size-5 shrink-0" aria-hidden="true" />
          <span className="text-base font-semibold">Learn</span>
        </Link>
      ) : (
        <button type="button" disabled className={`btn btn-primary ${buttonClass}`}>
          <PiGraduationCap className="size-5 shrink-0" aria-hidden="true" />
          <span className="text-base font-semibold">Learn</span>
        </button>
      )}
      <Link
        to="/bank"
        className={`btn btn-secondary ${buttonClass}`}
        onPointerEnter={handlePointerEnter("bank")}
        onPointerLeave={handlePointerLeave}
      >
        <PiBankFill className="size-5 shrink-0" aria-hidden="true" />
        <span className="text-base font-semibold">Bank</span>
      </Link>
      <button
        type="button"
        className={`btn btn-accent col-span-2 ${buttonClass}`}
        onPointerEnter={handlePointerEnter("practice")}
        onPointerLeave={handlePointerLeave}
        onClick={handlePractice}
      >
        <PiBarbell className="size-5 shrink-0" aria-hidden="true" />
        <span className="text-base font-semibold">Practice</span>
      </button>
    </div>
  );
};

export default HomeButtons;
