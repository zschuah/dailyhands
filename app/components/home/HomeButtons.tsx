import type { MouseEvent, PointerEvent } from "react";
import { PiBankFill, PiBarbell, PiGraduationCap } from "react-icons/pi";
import { Link } from "react-router";
import { twMerge } from "tailwind-merge";

export type ButtonId = "learn" | "practice" | "bank";

type Props = {
  armed: ButtonId | null;
  onArm: (button: ButtonId) => void;
  onDisarm: () => void;
};

const buttonClass = "btn h-auto w-full gap-2 px-3 py-2";

const HomeButtons = ({ armed, onArm, onDisarm }: Props) => {
  const handlePointerEnter =
    (button: ButtonId) => (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType === "mouse") onArm(button);
    };

  const handlePointerLeave = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === "mouse") onDisarm();
  };

  const handleClick =
    (button: ButtonId, activate: () => void) =>
    (event: MouseEvent<HTMLElement>) => {
      // detail 0 = keyboard/screen-reader activation, not a pointer click
      if (event.detail === 0) {
        onDisarm();
        activate();
        return;
      }
      if (armed !== button) {
        event.preventDefault();
        onArm(button);
        return;
      }
      onDisarm();
      activate();
    };

  const scrollToGame = () => {
    window.scrollTo({
      top: document.body.scrollHeight,
      behavior: "smooth",
    });
  };

  return (
    <div className="mt-2 grid w-full grid-cols-2 gap-2">
      <Link
        to="/learn"
        className={twMerge(
          "btn btn-primary",
          buttonClass,
          armed !== "learn" && "btn-dash",
        )}
        onPointerEnter={handlePointerEnter("learn")}
        onPointerLeave={handlePointerLeave}
        onClick={handleClick("learn", () => {})}
      >
        <PiGraduationCap className="size-5 shrink-0" aria-hidden="true" />
        <span className="text-base font-semibold">Learn</span>
      </Link>
      <Link
        to="/bank"
        className={twMerge(
          "btn btn-secondary",
          buttonClass,
          armed !== "bank" && "btn-dash",
        )}
        onPointerEnter={handlePointerEnter("bank")}
        onPointerLeave={handlePointerLeave}
        onClick={handleClick("bank", () => {})}
      >
        <PiBankFill className="size-5 shrink-0" aria-hidden="true" />
        <span className="text-base font-semibold">Bank</span>
      </Link>
      <button
        type="button"
        className={twMerge(
          "btn btn-accent col-span-2",
          buttonClass,
          armed !== "practice" && "btn-dash",
        )}
        onPointerEnter={handlePointerEnter("practice")}
        onPointerLeave={handlePointerLeave}
        onClick={handleClick("practice", scrollToGame)}
      >
        <PiBarbell className="size-5 shrink-0" aria-hidden="true" />
        <span className="text-base font-semibold">Practice</span>
      </button>
    </div>
  );
};

export default HomeButtons;
