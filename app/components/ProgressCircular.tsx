import { useEffect, useState, type CSSProperties } from "react";
import SlotCounter from "react-slot-counter";

type Props = {
  unlocked: number;
  total: number;
};

const ProgressCircular = ({ unlocked, total }: Props) => {
  const percent = (unlocked / total) * 100;

  const [isFilled, setIsFilled] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setIsFilled(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="flex items-center gap-4">
      <div className="relative flex size-16">
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full border-4 border-base-content/15"
        />
        <span
          className="radial-progress text-primary"
          role="progressbar"
          aria-label="Words unlocked"
          aria-valuenow={unlocked}
          aria-valuemin={0}
          aria-valuemax={total}
          style={
            {
              "--value": isFilled ? percent : 0,
              "--size": "4rem",
              "--thickness": "4px",
              transition: "--radialprogress 1s ease-out",
            } as CSSProperties
          }
        >
          <SlotCounter
            value={unlocked}
            startValue={0}
            sequentialAnimationMode
            duration={1}
            containerClassName="text-base font-bold"
          />
        </span>
      </div>

      <p className="text-base">of {total} words unlocked</p>
    </div>
  );
};

export default ProgressCircular;
