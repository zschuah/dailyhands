import {
  createContext,
  useContext,
  useMemo,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import { useSSRLocalStorage } from "~/hooks/useSSRLocalStorage";
import { useStreak } from "~/hooks/useStreak";

type AppContextType = {
  learnedIds: string[];
  setLearnedIds: Dispatch<SetStateAction<string[]>>;
  streakCount: number;
  ringProgress: number;
  advanceDailyGoal: (steps?: number) => void;
  resetStreak: () => void;
  activeCelebration: number | null;
  setActiveCelebration: Dispatch<SetStateAction<number | null>>;
  isMenuOpen: boolean;
  setIsMenuOpen: Dispatch<SetStateAction<boolean>>;
};

const NULL_CONTEXT: AppContextType = {
  learnedIds: [],
  setLearnedIds: () => {},
  streakCount: 0,
  ringProgress: 0,
  advanceDailyGoal: () => {},
  resetStreak: () => {},
  activeCelebration: null,
  setActiveCelebration: () => {},
  isMenuOpen: false,
  setIsMenuOpen: () => {},
};

const AppContext = createContext<AppContextType>(NULL_CONTEXT);

export const AppProvider = ({ children }: { children: React.ReactNode }) => {
  const [learnedIds, setLearnedIds] = useSSRLocalStorage<string[]>(
    "learnedSigns",
    [],
  );
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const streak = useStreak();

  // Memoize the context value so it doesn't trigger accidental re-renders
  const contextValue = useMemo(
    () => ({
      learnedIds,
      setLearnedIds,
      isMenuOpen,
      setIsMenuOpen,
      ...streak,
    }),
    [learnedIds, setLearnedIds, isMenuOpen, streak],
  );

  return (
    <AppContext.Provider value={contextValue}>{children}</AppContext.Provider>
  );
};

export const useAppContext = () => {
  return useContext(AppContext);
};
