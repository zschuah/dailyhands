import {
  createContext,
  useContext,
  useMemo,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import { useSSRLocalStorage } from "~/hooks/useSSRLocalStorage";

type AppContextType = {
  score: number;
  setScore: Dispatch<SetStateAction<number>>;
  learnedIds: string[];
  setLearnedIds: Dispatch<SetStateAction<string[]>>;
  isMenuOpen: boolean;
  setIsMenuOpen: Dispatch<SetStateAction<boolean>>;
};

const NULL_CONTEXT: AppContextType = {
  score: 0,
  setScore: () => {},
  learnedIds: [],
  setLearnedIds: () => {},
  isMenuOpen: false,
  setIsMenuOpen: () => {},
};

const AppContext = createContext<AppContextType>(NULL_CONTEXT);

export const AppProvider = ({ children }: { children: React.ReactNode }) => {
  const [score, setScore] = useSSRLocalStorage("score", 0);
  const [learnedIds, setLearnedIds] = useSSRLocalStorage<string[]>(
    "learnedSigns",
    [],
  );
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Memoize the context value so it doesn't trigger accidental re-renders
  const contextValue = useMemo(
    () => ({ score, setScore, learnedIds, setLearnedIds, isMenuOpen, setIsMenuOpen }),
    [score, learnedIds, isMenuOpen],
  );

  return (
    <AppContext.Provider value={contextValue}>{children}</AppContext.Provider>
  );
};

export const useAppContext = () => {
  return useContext(AppContext);
};
