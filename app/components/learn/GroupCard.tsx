import { PiCheckCircleFill } from "react-icons/pi";
import { Link } from "react-router";
import { twMerge } from "tailwind-merge";

type Props = {
  to: string;
  label: string;
  learnedCount: number;
  total: number;
  layout?: "tile" | "row";
};

const GroupCard = ({
  to,
  label,
  learnedCount,
  total,
  layout = "tile",
}: Props) => {
  const isCompleted = learnedCount === total;
  const isRow = layout === "row";

  const bar = (
    <progress
      className="progress progress-success w-full"
      value={learnedCount}
      max={total}
    />
  );

  const tick = (
    <PiCheckCircleFill
      className="text-xl text-success shrink-0 pointer-events-none"
      role="img"
      aria-label="Completed"
    />
  );

  return (
    <div
      className={twMerge(
        "relative bg-base-200 rounded-2xl shadow-md flex flex-col gap-2",
        isRow ? "px-4 py-3" : "p-3 items-center",
      )}
    >
      <div className="flex items-center gap-2">
        <Link
          to={to}
          className="font-semibold after:absolute after:inset-0 after:rounded-2xl"
        >
          {label}
        </Link>
        {isRow && isCompleted && tick}
      </div>
      {isRow ? (
        !isCompleted && (
          <div className="flex h-5 w-full items-center justify-center pointer-events-none">
            {bar}
          </div>
        )
      ) : (
        <div className="flex h-5 w-full items-center justify-center pointer-events-none">
          {isCompleted ? tick : bar}
        </div>
      )}
    </div>
  );
};

export default GroupCard;
