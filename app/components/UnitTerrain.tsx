import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import belt from "~/hairline/belt";
import { HL } from "~/hairline/kernel";
import terrain from "~/hairline/terrain";
import { getUnitStates, pickSessionEntries, type UnitState } from "~/utils/unitState";

const TERRAIN_VALUE = terrain.range[1];
const BELT_VALUE = belt.range[1];
const FRAME_TOP = 35;
const FRAME_HEIGHT = 250;
const VIEWBOX = `0 ${FRAME_TOP} 400 ${FRAME_HEIGHT}`;
const FRAME = { top: FRAME_TOP, height: FRAME_HEIGHT };

const readStore = () => {
  let text = "rest";
  return {
    get textContent() {
      return text;
    },
    set textContent(value: string) {
      text = value == null ? "" : String(value);
    },
  };
};

const TerrainStage = ({
  pillars,
  selectedUnit,
  unlockedCount,
  isLocked,
  onSelect,
  onLearn,
}: {
  pillars: UnitState[];
  selectedUnit: string;
  unlockedCount: number;
  isLocked: boolean;
  onSelect: (label: string) => void;
  onLearn: () => void;
}) => {
  const stageRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    HL.inject(document);
    const svg = HL.mk(
      "svg",
      { viewBox: VIEWBOX, "aria-hidden": "true" },
      stage,
    ) as SVGElement;

    const handle = terrain.mount(
      {
        stage,
        svg,
        read: readStore(),
        pillars,
        frame: FRAME,
        selected: selectedUnit,
        onSelect,
      },
      TERRAIN_VALUE,
    );

    return () => {
      handle.destroy();
      svg.remove();
    };
    // Mount once per pillars; selection changes are handled inside the figure.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pillars]);

  return (
    <>
      <div
        ref={stageRef}
        data-hairline="terrain"
        style={{ aspectRatio: "8 / 5" }}
        role="img"
        aria-label={terrain.means}
      />
      <div className="flex h-36 flex-col items-center justify-center gap-2 p-4">
        <p className="text-zinc-600">
          You have unlocked {unlockedCount} units
        </p>
        <button
          type="button"
          className="btn btn-primary"
          disabled={isLocked}
          onClick={onLearn}
        >
          Learn {selectedUnit}
        </button>
        <p className="min-h-5 text-sm text-zinc-500" aria-live="polite">
          {isLocked ? "Unit locked" : ""}
        </p>
      </div>
    </>
  );
};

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

const UnitTerrain = () => {
  const pillars = useMemo(() => getUnitStates(), []);
  const defaultUnit = useMemo(
    () => pillars.find((pillar) => pillar.current)?.label ?? "",
    [pillars],
  );
  const [selectedUnit, setSelectedUnit] = useState(defaultUnit);
  const [view, setView] = useState<"terrain" | "belt">("terrain");
  const [sessionWords, setSessionWords] = useState<string[]>([]);
  const selected = pillars.find((pillar) => pillar.label === selectedUnit);
  const isLocked = selected ? !selected.available : false;
  const unlockedCount = pillars.filter((pillar) => pillar.available).length;

  useEffect(() => {
    if (view !== "belt") return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setView("terrain");
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [view]);

  return (
    <div className="w-[min(88vw,520px)] overflow-hidden rounded-3xl border border-zinc-300 bg-white shadow-sm">
      {view === "terrain" ? (
        <TerrainStage
          pillars={pillars}
          selectedUnit={selectedUnit}
          unlockedCount={unlockedCount}
          isLocked={isLocked}
          onSelect={setSelectedUnit}
          onLearn={() => {
            if (!selected?.available) return;
            setSessionWords(pickSessionEntries(selected).map((sign) => sign.name));
            setView("belt");
          }}
        />
      ) : (
        <BeltStage
          words={sessionWords}
          unitLabel={selectedUnit}
          onBack={() => setView("terrain")}
        />
      )}
    </div>
  );
};

export default UnitTerrain;
