import {
  createContext,
  useCallback,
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
  isMenuOpen: boolean;
  openMenu: () => void;
  closeMenu: () => void;
};

const NULL_CONTEXT: AppContextType = {
  score: 0,
  setScore: () => {},
  isMenuOpen: false,
  openMenu: () => {},
  closeMenu: () => {},
};

const AppContext = createContext<AppContextType>(NULL_CONTEXT);

export const AppProvider = ({ children }: { children: React.ReactNode }) => {
  const [score, setScore] = useSSRLocalStorage("score", 0);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const openMenu = useCallback(() => setIsMenuOpen(true), []);
  const closeMenu = useCallback(() => setIsMenuOpen(false), []);

  // Memoize the context value so it doesn't trigger accidental re-renders
  const contextValue = useMemo(
    () => ({ score, setScore, isMenuOpen, openMenu, closeMenu }),
    [score, isMenuOpen, openMenu, closeMenu],
  );

  return (
    <AppContext.Provider value={contextValue}>{children}</AppContext.Provider>
  );
};

export const useAppContext = () => {
  return useContext(AppContext);
};
