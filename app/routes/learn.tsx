import { useMemo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { twMerge } from "tailwind-merge";
import NavbarIsland from "~/components/NavbarIsland";
import ProgressCircular from "~/components/ProgressCircular";
import GroupCard from "~/components/learn/GroupCard";
import { useAppContext } from "~/context/AppContext";
import {
  LEARN_TOPICS_PATH,
  LEARN_UNITS_PATH,
  TOPICS,
  UNITS,
  getLearnedCount,
  getUnlockedIds,
  getUpcomingUnit,
} from "~/utils/learnSession";
import { createMeta } from "~/utils/meta";
import { SIGN_LIST } from "~/utils/signList";
import type { Route } from "./+types/learn";

export function meta({}: Route.MetaArgs) {
  return createMeta({ title: "Learn" });
}

export default function Learn() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { learnedIds } = useAppContext();

  const isTopicsTab = searchParams.get("tab") === "topics";

  const learnedIdSet = useMemo(() => new Set(learnedIds), [learnedIds]);
  const unlockedCount = useMemo(
    () => getUnlockedIds(learnedIds).size,
    [learnedIds],
  );
  const upcomingUnit = useMemo(() => getUpcomingUnit(learnedIds), [learnedIds]);
  const upcomingLearnedCount = upcomingUnit
    ? getLearnedCount(upcomingUnit, learnedIdSet)
    : 0;

  const groups = isTopicsTab
    ? TOPICS.map((topic) => ({
        key: topic.tag,
        to: `/learn/topic/${topic.tag}`,
        label: topic.name,
        words: topic.words,
      }))
    : UNITS.map((unit) => ({
        key: unit.lesson,
        to: `/learn/unit/${unit.number}`,
        label: `Unit ${unit.number}`,
        words: unit.words,
      }));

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

        <div role="tablist" className="tabs tabs-box">
          <Link
            role="tab"
            aria-selected={!isTopicsTab}
            to={LEARN_UNITS_PATH}
            className={twMerge("tab", !isTopicsTab && "tab-active")}
          >
            Units
          </Link>
          <Link
            role="tab"
            aria-selected={isTopicsTab}
            to={LEARN_TOPICS_PATH}
            className={twMerge("tab", isTopicsTab && "tab-active")}
          >
            Topics
          </Link>
        </div>

        {!isTopicsTab && upcomingUnit && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              navigate(`/learn/unit/${upcomingUnit.number}`, {
                state: { autoStart: true },
              })
            }
          >
            {upcomingLearnedCount > 0 ? "Continue" : "Start"} Unit{" "}
            {upcomingUnit.number}
          </button>
        )}

        <ul
          className={twMerge(
            "gap-3 w-full max-w-md",
            isTopicsTab ? "flex flex-col" : "grid grid-cols-3 sm:grid-cols-5",
          )}
        >
          {groups.map((group) => (
            <li key={group.key}>
              <GroupCard
                to={group.to}
                label={group.label}
                learnedCount={getLearnedCount(group, learnedIdSet)}
                total={group.words.length}
                layout={isTopicsTab ? "row" : "tile"}
              />
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
