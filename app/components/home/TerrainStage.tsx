import { useLayoutEffect, useRef } from "react";
import { HL } from "~/hairline/kernel";
import terrain from "~/hairline/terrain";
import type { UnitState } from "~/utils/unitState";
import { FRAME, readStore, VIEWBOX } from "./stage";

const TERRAIN_VALUE = terrain.range[1];

const TerrainStage = ({
  pillars,
  selectedUnit,
  unlockedCount,
  isLocked,
  onSelect,
  onLearn,
  onBack,
  flourish,
}: {
  pillars: UnitState[];
  selectedUnit: string;
  unlockedCount: number;
  isLocked: boolean;
  onSelect: (label: string) => void;
  onLearn: () => void;
  onBack: () => void;
  flourish: boolean;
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
        flourish,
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
        <div className="flex justify-center gap-2">
          <button type="button" className="btn btn-secondary" onClick={onBack}>
            Back
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={isLocked}
            onClick={onLearn}
          >
            Learn {selectedUnit}
          </button>
        </div>
        <p className="min-h-5 text-sm text-zinc-500" aria-live="polite">
          {isLocked ? "Unit locked" : ""}
        </p>
      </div>
    </>
  );
};

export default TerrainStage;
