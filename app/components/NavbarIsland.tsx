import { usePrevious } from "@uidotdev/usehooks";
import { PiBarbell } from "react-icons/pi";
import { TiArrowSortedDown, TiArrowSortedUp } from "react-icons/ti";
import { useLocation, useNavigate } from "react-router";
import SlotCounter from "react-slot-counter";
import { twMerge } from "tailwind-merge";
import HamburgerIcon from "~/assets/icons/HamburgerIcon";
import { useAppContext } from "~/context/AppContext";
import NavbarIslandLogo from "~/components/NavbarIslandLogo";

type Props = {
  isScrolled: boolean;
  isHidden?: boolean;
};

const NavbarIsland = ({ isScrolled, isHidden }: Props) => {
  const navigate = useNavigate();
  const location = useLocation();

  const { score, isMenuOpen, setIsMenuOpen } = useAppContext();
  const prevScore = usePrevious(score);

  const handleClickLogo = () => {
    setIsMenuOpen(false);

    if (location.pathname === "/") {
      // Wait a frame so the menu's scroll lock is released first
      requestAnimationFrame(() => {
        window.scrollTo({
          top: 0,
          behavior: "smooth",
        });
      });
    } else {
      navigate("/");
    }
  };

  return (
    <nav
      className={twMerge(
        "fixed top-5 left-1/2 -translate-x-1/2 h-16 w-9/10 max-w-3xl bg-base-300 rounded-full z-60",
        "transition duration-500 select-none",
        isScrolled && "bg-base-200 shadow-2xl",
        isHidden && "-translate-y-32",
      )}
    >
      <NavbarIslandLogo
        onClick={handleClickLogo}
        className={twMerge(
          "absolute transition-all duration-700",
          isScrolled
            ? "top-1/2 left-6 -translate-y-1/2 text-xl md:text-3xl"
            : "top-[45vh] left-1/2 -translate-x-1/2 translate-y-[-530%] md:translate-y-[-330%] text-5xl md:text-7xl",
        )}
      />

      <section
        inert={!isScrolled}
        className={twMerge(
          "h-full flex items-center justify-between mx-6",
          "opacity-0 pointer-events-none transition duration-700",
          isScrolled && "opacity-100 pointer-events-auto",
        )}
      >
        {/* Empty span for justify between */}
        <span className="w-20 md:w-10"></span>

        <div className="flex items-center">
          <PiBarbell className="text-2xl mr-1" />
          <SlotCounter
            containerClassName="text-lg font-bold"
            value={score}
            sequentialAnimationMode
            autoAnimationStart={false}
          />
          {score > prevScore && (
            <TiArrowSortedUp className="text-3xl text-green-500" />
          )}
          {score < prevScore && (
            <TiArrowSortedDown className="text-3xl text-red-500" />
          )}
        </div>

        <button
          id="menu-toggle"
          type="button"
          onClick={() => setIsMenuOpen((prev) => !prev)}
          aria-expanded={isMenuOpen}
          aria-controls="main-menu"
          aria-label={isMenuOpen ? "Close menu" : "Open menu"}
          className="cursor-pointer"
        >
          <HamburgerIcon isOpen={isMenuOpen} className="text-2xl" />
        </button>
      </section>
    </nav>
  );
};

export default NavbarIsland;
