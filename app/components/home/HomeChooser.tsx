import { PiGraduationCap, PiHandWaving } from "react-icons/pi";

type Props = {
  onLearn: () => void;
  onPractice: () => void;
};

const choiceButtonClass =
  "btn h-auto w-full justify-start gap-4 whitespace-normal px-5 py-4 text-left";

const HomeChooser = ({ onLearn, onPractice }: Props) => {
  return (
    <div className="relative">
      <div className="aspect-8/5" aria-hidden="true" />
      <div className="h-36" aria-hidden="true" />
      <div className="absolute inset-0 flex flex-col justify-center gap-4 p-6">
        <button
          type="button"
          className={`btn btn-primary ${choiceButtonClass}`}
          onClick={onLearn}
        >
          <PiGraduationCap className="size-8 shrink-0" aria-hidden="true" />
          <span className="flex flex-col items-start">
            <span className="text-lg font-semibold">Learn</span>
            <span className="text-sm font-normal opacity-90">
              Add more words to your knowledge bank
            </span>
          </span>
        </button>
        <button
          type="button"
          className={`btn btn-secondary ${choiceButtonClass}`}
          onClick={onPractice}
        >
          <PiHandWaving className="size-8 shrink-0" aria-hidden="true" />
          <span className="flex flex-col items-start">
            <span className="text-lg font-semibold">Practice</span>
            <span className="text-sm font-normal opacity-90">
              Start practicing what you know
            </span>
          </span>
        </button>
      </div>
    </div>
  );
};

export default HomeChooser;
