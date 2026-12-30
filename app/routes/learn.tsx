import { useMemo } from "react";
import { PiCheckCircleFill } from "react-icons/pi";
import { Link, useNavigate } from "react-router";
import NavbarIsland from "~/components/NavbarIsland";
import ProgressCircular from "~/components/ProgressCircular";
import { useAppContext } from "~/context/AppContext";
import { UNITS, getLearnedCount, getUnlockedIds, getUpcomingUnit } from "~/utils/learnSession";
import { createMeta } from "~/utils/meta";
import { SIGN_LIST } from "~/utils/signList";
import type { Route } from "./+types/learn";

export function meta({}: Route.MetaArgs) {
  return createMeta({ title: "Learn" });
}

export default function Learn() {
  const navigate = useNavigate();
  const { learnedIds } = useAppContext();

  const learnedIdSet = useMemo(() => new Set(learnedIds), [learnedIds]);
  const unlockedCount = useMemo(
    () => getUnlockedIds(learnedIds).size,
    [learnedIds],
  );
  const upcomingUnit = useMemo(() => getUpcomingUnit(learnedIds), [learnedIds]);
  const upcomingLearnedCount = upcomingUnit
    ? getLearnedCount(upcomingUnit, learnedIdSet)
    : 0;

  return (
    <div className="min-h-dvh bg-base-300">
      <NavbarIsland isScrolled />

      <main className="min-h-dvh flex flex-col items-center gap-6 px-4 pt-28 pb-16">
        <h1 className="text-4xl md:text-5xl select-none">Learn</h1>

        <div className="flex flex-col items-center gap-2">
          <ProgressCircular count={unlockedCount} total={SIGN_LIST.length} />
          <p className="text-sm text-base-content/60">
            Progress is only stored on this device.
          </p>
        </div>

        {upcomingUnit && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              navigate(`/learn/unit-${upcomingUnit.number}`, {
                state: { autoStart: true },
              })
            }
          >
            {upcomingLearnedCount > 0 ? "Continue" : "Start"} Unit{" "}
            {upcomingUnit.number}
          </button>
        )}

        <ul className="grid grid-cols-3 sm:grid-cols-5 gap-3 w-full max-w-md">
          {UNITS.map((unit) => {
            const learnedCount = getLearnedCount(unit, learnedIdSet);
            const isCompleted = learnedCount === unit.words.length;

            return (
              <li
                key={unit.number}
                className="relative bg-base-200 rounded-2xl shadow-md p-3 flex flex-col items-center gap-2"
              >
                <Link
                  to={`/learn/unit-${unit.number}`}
                  className="font-semibold after:absolute after:inset-0 after:rounded-2xl"
                >
                  Unit {unit.number}
                </Link>
                <div className="flex h-5 w-full items-center justify-center pointer-events-none">
                  {isCompleted ? (
                    <PiCheckCircleFill
                      className="text-xl text-success"
                      role="img"
                      aria-label="Completed"
                    />
                  ) : (
                    <progress
                      className="progress progress-success w-full"
                      value={learnedCount}
                      max={unit.words.length}
                    />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </main>
    </div>
  );
}
