import { PiLockFill } from "react-icons/pi";
import { Link } from "react-router";
import ProgressCircular from "~/components/ProgressCircular";
import { PRACTICE_UNLOCK_COUNT } from "~/utils/learnSession";

type Props = {
  unlockedCount: number;
};

const PracticeLocked = ({ unlockedCount }: Props) => {
  return (
    <div className="flex flex-col items-center gap-4 text-center px-4">
      <PiLockFill className="text-5xl text-base-content/40" aria-hidden="true" />
      <h2 className="text-2xl md:text-3xl">
        Practice unlocks at {PRACTICE_UNLOCK_COUNT} words
      </h2>
      <ProgressCircular count={unlockedCount} total={PRACTICE_UNLOCK_COUNT} />
      <Link to="/learn" className="btn btn-primary">
        Go to Learn
      </Link>
    </div>
  );
};

export default PracticeLocked;
