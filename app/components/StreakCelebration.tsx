import { useEffect } from "react";
import SketchCanvas from "~/components/roughjs/SketchCanvas";
import { useAppContext } from "~/context/AppContext";
import { FIRE_SKETCH } from "~/utils/roughjs/specs";

const StreakCelebration = () => {
  const { activeCelebration, setActiveCelebration } = useAppContext();

  useEffect(() => {
    if (activeCelebration === null) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActiveCelebration(null);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeCelebration, setActiveCelebration]);

  if (activeCelebration === null) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${activeCelebration}-day streak!`}
      onClick={() => setActiveCelebration(null)}
      className="fixed inset-0 z-70 flex flex-col items-center justify-center gap-2 bg-black/80 p-6 text-center text-base-100"
    >
      <SketchCanvas
        key={activeCelebration}
        spec={FIRE_SKETCH}
        className="w-72 h-72 md:w-80 md:h-80"
      />
      <div className="space-y-1">
        <h2 className="text-3xl font-semibold">
          {activeCelebration}-day streak!
        </h2>
        <p className="text-sm opacity-70">Tap anywhere to continue.</p>
      </div>
    </div>
  );
};

export default StreakCelebration;
