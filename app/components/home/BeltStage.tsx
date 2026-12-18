import { useLayoutEffect, useRef, useState } from "react";
import belt from "~/hairline/belt";
import { HL } from "~/hairline/kernel";
import { FRAME, readStore, VIEWBOX } from "./stage";

const BELT_VALUE = belt.range[1];

const BeltStage = ({
  words,
  unitLabel,
  onBack,
}: {
  words: string[];
  unitLabel: string;
  onBack: () => void;
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const labelId = useRef(0);
  const [activeWord, setActiveWord] = useState<{ word: string; id: number } | null>(
    null,
  );

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    HL.inject(document);
    const svg = HL.mk(
      "svg",
      { viewBox: VIEWBOX, "aria-hidden": "true" },
      stage,
    ) as SVGElement;

    const handle = belt.mount(
      {
        stage,
        svg,
        read: readStore(),
        words,
        frame: FRAME,
        onWord: (word) => {
          labelId.current += 1;
          setActiveWord({ word, id: labelId.current });
        },
      },
      BELT_VALUE,
    );

    return () => {
      handle.destroy();
      svg.remove();
    };
  }, [words]);

  return (
    <>
      <div className="relative">
        <div
          ref={stageRef}
          data-hairline="belt"
          style={{ aspectRatio: "8 / 5" }}
          role="img"
          aria-label={belt.means}
        />
        {activeWord && (
          <span
            key={activeWord.id}
            className="pointer-events-none absolute top-[34%] right-[5%] w-[46%] text-center text-base font-medium text-zinc-800 animate-[wordLabel_0.7s_ease-out_forwards] md:text-lg"
          >
            {activeWord.word}
          </span>
        )}
      </div>
      <div className="flex h-36 flex-col items-center justify-center gap-2 px-4">
        <h2 className="text-center text-lg font-semibold">{unitLabel}</h2>
        <div className="flex justify-center gap-2">
          <button type="button" className="btn btn-secondary" onClick={onBack}>
            Back
          </button>
          <button type="button" className="btn btn-primary">
            Start
          </button>
        </div>
      </div>
    </>
  );
};

export default BeltStage;
