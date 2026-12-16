import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { HL } from "~/hairline/kernel";
import terrain from "~/hairline/terrain";
import { getUnitStates } from "~/utils/unitState";

const TERRAIN_VALUE = terrain.range[1];
const FRAME_TOP = 35;
const FRAME_HEIGHT = 250;
const VIEWBOX = `0 ${FRAME_TOP} 400 ${FRAME_HEIGHT}`;
const FRAME = { top: FRAME_TOP, height: FRAME_HEIGHT };

const UnitTerrain = () => {
  const stageRef = useRef<HTMLDivElement>(null);
  const pillars = useMemo(() => getUnitStates(), []);
  const defaultUnit = useMemo(
    () => pillars.find((pillar) => pillar.current)?.label ?? "",
    [pillars],
  );
  const [selectedUnit, setSelectedUnit] = useState(defaultUnit);
  const selected = pillars.find((pillar) => pillar.label === selectedUnit);
  const isLocked = selected ? !selected.available : false;
  const unlockedCount = pillars.filter((pillar) => pillar.available).length;

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    HL.inject(document);
    const svg = HL.mk(
      "svg",
      { viewBox: VIEWBOX, "aria-hidden": "true" },
      stage,
    ) as SVGElement;

    let text = "rest";
    const read = {
      get textContent() {
        return text;
      },
      set textContent(value: string) {
        text = value == null ? "" : String(value);
      },
    };

    const handle = terrain.mount(
      { stage, svg, read, pillars, frame: FRAME, onSelect: setSelectedUnit },
      TERRAIN_VALUE,
    );

    return () => {
      handle.destroy();
      svg.remove();
    };
  }, [pillars]);

  return (
    <div className="w-[min(88vw,520px)] overflow-hidden rounded-3xl border border-zinc-300 bg-white shadow-sm">
      <div
        ref={stageRef}
        data-hairline="terrain"
        style={{ aspectRatio: "8 / 5" }}
        role="img"
        aria-label={terrain.means}
      />
      <div className="flex flex-col items-center gap-2 p-4">
        <p className="text-zinc-600">
          You have unlocked {unlockedCount} units
        </p>
        <button type="button" className="btn btn-primary" disabled={isLocked}>
          Learn {selectedUnit}
        </button>
        <p className="min-h-5 text-sm text-zinc-500" aria-live="polite">
          {isLocked ? "Unit locked" : ""}
        </p>
      </div>
    </div>
  );
};

export default UnitTerrain;
