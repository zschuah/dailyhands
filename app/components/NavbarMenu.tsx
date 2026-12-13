import { useEffect, useRef } from "react";
import {
  PiArrowCounterClockwiseBold,
  PiBankFill,
  PiHandWavingFill,
  PiSkullFill,
} from "react-icons/pi";
import { Link, useLocation } from "react-router";
import { twMerge } from "tailwind-merge";
import { useAppContext } from "~/context/AppContext";

const NavbarMenu = () => {
  const { setScore, isMenuOpen, setIsMenuOpen } = useAppContext();
  const { pathname } = useLocation();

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

  // Lock body scroll while open, compensating for the scrollbar width
  useEffect(() => {
    if (!isMenuOpen) return;

    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = "hidden";
    document.body.style.paddingRight = `${scrollbarWidth}px`;

    return () => {
      document.body.style.overflow = "";
      document.body.style.paddingRight = "";
    };
  }, [isMenuOpen]);

  const handleResetScore = () => {
    const isConfirm = confirm("Are you sure you want to reset your score?");

    if (isConfirm) {
      setIsMenuOpen(false);
      returnFocusToToggle();
      setScore(0);
    }
  };

  return (
    <>
      <div
        aria-hidden="true"
        onClick={handleDismiss}
        className={twMerge(
          "fixed inset-0 z-40 bg-black/50 transition-opacity duration-250",
          "motion-reduce:transition-none",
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
          "rounded-3xl bg-zinc-200 p-4 shadow-2xl",
          "transition-[transform,opacity] motion-reduce:transition-none",
          isMenuOpen
            ? "opacity-100 duration-400 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
            : "pointer-events-none opacity-0 duration-225 ease-in",
        )}
      >
        <ul className="menu menu-lg w-full bg-transparent p-0">
          <li>
            <Link
              ref={firstItemRef}
              to="/"
              onClick={() => setIsMenuOpen(false)}
              className={pathname === "/" ? "menu-active" : ""}
            >
              <PiHandWavingFill className="text-2xl" />
              <span>Home</span>
            </Link>
          </li>

          <li>
            <Link
              to="/bank"
              onClick={() => setIsMenuOpen(false)}
              className={pathname === "/bank" ? "menu-active" : ""}
            >
              <PiBankFill className="text-2xl" />
              <span>Bank</span>
            </Link>
          </li>

          <li>
            <Link
              to="/hard-mode"
              onClick={() => setIsMenuOpen(false)}
              className={pathname === "/hard-mode" ? "menu-active" : ""}
            >
              <PiSkullFill className="text-2xl" />
              <span>Hard Mode</span>
            </Link>
          </li>
        </ul>

        <div aria-hidden="true" className="divider my-1" />

        <ul className="menu menu-lg w-full bg-transparent p-0">
          <li>
            <button onClick={handleResetScore}>
              <PiArrowCounterClockwiseBold className="text-2xl" />
              <span>Reset score</span>
            </button>
          </li>
        </ul>
      </nav>
    </>
  );
};

export default NavbarMenu;
