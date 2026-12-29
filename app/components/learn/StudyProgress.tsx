import { twMerge } from "tailwind-merge";

type Props = {
  current: number;
  total: number;
  isFinished?: boolean;
  wrongCount?: number;
};

const StudyProgress = ({
  current,
  total,
  isFinished,
  wrongCount = 0,
}: Props) => {
  const initWidth = ((current + 1) / (total + 1)) * 100;
  const percentWidth = isFinished ? 100 : initWidth * Math.pow(0.9, wrongCount);

  return (
    <div className="flex w-60 h-4 bg-slate-200 rounded-full overflow-hidden">
      <div
        className={twMerge(
          "rounded-full bg-secondary",
          "transition-all duration-500 motion-reduce:transition-none",
          !isFinished && wrongCount > 0 && "bg-accent",
          isFinished && "bg-primary",
        )}
        style={{ width: percentWidth + "%" }}
      />
    </div>
  );
};

export default StudyProgress;
