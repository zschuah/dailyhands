export const DAILY_GOAL_CORRECT = 5;

export type StreakData = {
  count: number;
  lastStreakDate: string | null;
  progressDate: string;
  progressCorrect: number;
};

export const DEFAULT_STREAK: StreakData = {
  count: 0,
  lastStreakDate: null,
  progressDate: "",
  progressCorrect: 0,
};

export const getTodayString = (date: Date = new Date()): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const getYesterdayString = (today: string = getTodayString()): string => {
  const [year, month, day] = today.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() - 1);
  return getTodayString(date);
};

export const getStreakDisplay = (data: StreakData, today: string) => {
  const earnedToday = data.lastStreakDate === today;
  const yesterday = getYesterdayString(today);
  const isAlive = earnedToday || data.lastStreakDate === yesterday;

  return {
    count: isAlive ? data.count : 0,
    ringProgress: earnedToday
      ? DAILY_GOAL_CORRECT
      : data.progressDate === today
        ? data.progressCorrect
        : 0,
  };
};
