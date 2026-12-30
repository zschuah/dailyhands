import { useLockBodyScroll } from "@uidotdev/usehooks";
import { useEffect, useMemo, useRef } from "react";
import {
  PiBankFill,
  PiFireFill,
  PiGraduationCapFill,
  PiHandWavingFill,
  PiLockFill,
  PiSkullFill,
} from "react-icons/pi";
import { NavLink } from "react-router";
import { twMerge } from "tailwind-merge";
import { useAppContext } from "~/context/AppContext";
import { PRACTICE_UNLOCK_COUNT, getUnlockedIds } from "~/utils/learnSession";

const ScrollLock = () => {
  useLockBodyScroll();
  return null;
};

const NavbarMenu = () => {
  const {
    learnedIds,
    setLearnedIds,
    resetStreak,
    isMenuOpen,
    setIsMenuOpen,
  } = useAppContext();
  const unlockedCount = useMemo(
    () => getUnlockedIds(learnedIds).size,
    [learnedIds],
  );
  const isHardModeLocked = unlockedCount < PRACTICE_UNLOCK_COUNT;

  const firstItemRef = useRef<HTMLAnchorElement>(null);

  const returnFocusToToggle = () => {
    requestAnimationFrame(() => {
      document.getElementById("menu-toggle")?.focus();
    });
  };

  const handleDismiss = () => {
    setIsMenuOpen(false);
    returnFocusToToggle();
  };

  const handleResetStreak = () => {
    const isConfirm = confirm("Are you sure you want to reset your streak?");

    if (isConfirm) {
      setIsMenuOpen(false);
      returnFocusToToggle();
      resetStreak();
    }
  };

  const handleResetProgress = () => {
    const isConfirm = confirm("Are you sure you want to reset your progress?");

    if (isConfirm) {
      setIsMenuOpen(false);
      returnFocusToToggle();
      setLearnedIds([]);
    }
  };

  // Focus the first item on open and close on Escape
  useEffect(() => {
    if (!isMenuOpen) return;

    firstItemRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
        returnFocusToToggle();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMenuOpen, setIsMenuOpen]);

  return (
    <>
      {isMenuOpen && <ScrollLock />}

      <div
        aria-hidden="true"
        onClick={handleDismiss}
        className={twMerge(
          "fixed inset-0 z-40 bg-black/50 transition-opacity duration-250",
          isMenuOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />

      <nav
        id="main-menu"
        aria-label="Main menu"
        inert={!isMenuOpen}
        style={{
          transform: isMenuOpen
            ? "translateY(0)"
            : "translateY(calc(-100% - 2rem))",
        }}
        className={twMerge(
          "fixed inset-x-0 top-24 mx-auto z-50 w-9/10 max-w-md",
          "rounded-3xl bg-base-200 p-4 shadow-2xl",
          "transition-[transform,opacity]",
          isMenuOpen
            ? "opacity-100 duration-400 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
            : "pointer-events-none opacity-0 duration-225 ease-in",
        )}
      >
        <ul className="menu menu-lg w-full bg-transparent p-0">
          <li>
            <NavLink
              ref={firstItemRef}
              to="/"
              onClick={() => setIsMenuOpen(false)}
              className={({ isActive }) => (isActive ? "menu-active" : "")}
            >
              <PiHandWavingFill className="text-2xl" />
              <span>Home</span>
            </NavLink>
          </li>

          <li>
            <NavLink
              to="/learn"
              onClick={() => setIsMenuOpen(false)}
              className={({ isActive }) => (isActive ? "menu-active" : "")}
            >
              <PiGraduationCapFill className="text-2xl" />
              <span>Learn</span>
            </NavLink>
          </li>

          <li>
            <NavLink
              to="/bank"
              onClick={() => setIsMenuOpen(false)}
              className={({ isActive }) => (isActive ? "menu-active" : "")}
            >
              <PiBankFill className="text-2xl" />
              <span>Bank</span>
            </NavLink>
          </li>

          <li className={isHardModeLocked ? "menu-disabled" : undefined}>
            {isHardModeLocked ? (
              <button type="button" disabled>
                <PiSkullFill className="text-2xl" />
                <span>Hard Mode</span>
                <PiLockFill className="ml-auto text-xl" aria-hidden="true" />
              </button>
            ) : (
              <NavLink
                to="/hard-mode"
                onClick={() => setIsMenuOpen(false)}
                className={({ isActive }) => (isActive ? "menu-active" : "")}
              >
                <PiSkullFill className="text-2xl" />
                <span>Hard Mode</span>
              </NavLink>
            )}
          </li>
        </ul>

        <div aria-hidden="true" className="divider my-1" />

        <ul className="menu menu-lg w-full bg-transparent p-0">
          <li>
            <button onClick={handleResetProgress}>
              <PiGraduationCapFill className="text-2xl" />
              <span>Reset Learn</span>
            </button>
          </li>
          <li>
            <button onClick={handleResetStreak}>
              <PiFireFill className="text-2xl" />
              <span>Reset Streak</span>
            </button>
          </li>
        </ul>
      </nav>
    </>
  );
};

export default NavbarMenu;
