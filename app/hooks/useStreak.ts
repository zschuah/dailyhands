import { useMemo, useState } from "react";
import { useSSRLocalStorage } from "~/hooks/useSSRLocalStorage";
import {
  DAILY_GOAL_CORRECT,
  DEFAULT_STREAK,
  getStreakDisplay,
  getTodayString,
  getYesterdayString,
  type StreakData,
} from "~/utils/streak";

export const useStreak = () => {
  const [streak, setStreak] = useSSRLocalStorage<StreakData>(
    "streak",
    DEFAULT_STREAK,
  );
  const [activeCelebration, setActiveCelebration] = useState<number | null>(
    null,
  );

  const display = getStreakDisplay(streak, getTodayString());

  const advanceDailyGoal = (steps = 1) => {
    const today = getTodayString();
    if (streak.lastStreakDate === today) return;

    const progressCorrect = Math.min(
      DAILY_GOAL_CORRECT,
      (streak.progressDate === today ? streak.progressCorrect : 0) + steps,
    );

    if (progressCorrect < DAILY_GOAL_CORRECT) {
      setStreak({ ...streak, progressDate: today, progressCorrect });
      return;
    }

    const count =
      streak.lastStreakDate === getYesterdayString(today)
        ? streak.count + 1
        : 1;
    setStreak({
      count,
      lastStreakDate: today,
      progressDate: today,
      progressCorrect: DAILY_GOAL_CORRECT,
    });
    setActiveCelebration(count);
  };

  const resetStreak = () => setStreak(DEFAULT_STREAK);

  return useMemo(
    () => ({
      streakCount: display.count,
      ringProgress: display.ringProgress,
      advanceDailyGoal,
      resetStreak,
      activeCelebration,
      setActiveCelebration,
    }),
    [streak, activeCelebration],
  );
};
