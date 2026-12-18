import { useEffect, useMemo, useState } from "react";
import { getUnitStates, pickSessionEntries } from "~/utils/unitState";
import BeltStage from "./BeltStage";
import HomeChooser from "./HomeChooser";
import TerrainStage from "./TerrainStage";

const HomeCard = () => {
  const pillars = useMemo(() => getUnitStates(), []);
  const defaultUnit = useMemo(
    () => pillars.find((pillar) => pillar.current)?.label ?? "",
    [pillars],
  );
  const [selectedUnit, setSelectedUnit] = useState(defaultUnit);
  const [view, setView] = useState<"chooser" | "terrain" | "belt">("chooser");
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

  const handlePractice = () => {
    window.scrollTo({
      top: document.body.scrollHeight,
      behavior: "smooth",
    });
  };

  return (
    <div className="w-[min(88vw,520px)] overflow-hidden rounded-3xl border border-zinc-300 bg-white shadow-sm">
      {view === "chooser" && (
        <HomeChooser
          onLearn={() => setView("terrain")}
          onPractice={handlePractice}
        />
      )}
      {view === "terrain" && (
        <TerrainStage
          pillars={pillars}
          selectedUnit={selectedUnit}
          unlockedCount={unlockedCount}
          isLocked={isLocked}
          onSelect={setSelectedUnit}
          onBack={() => setView("chooser")}
          onLearn={() => {
            if (!selected?.available) return;
            setSessionWords(pickSessionEntries(selected).map((sign) => sign.name));
            setView("belt");
          }}
        />
      )}
      {view === "belt" && (
        <BeltStage
          words={sessionWords}
          unitLabel={selectedUnit}
          onBack={() => setView("terrain")}
        />
      )}
    </div>
  );
};

export default HomeCard;
