import { useNavigate } from "react-router";
import { twMerge } from "tailwind-merge";

type Props = {
  className?: string;
  onClick?: () => void;
};

const NavbarIslandLogo = ({ className, onClick }: Props) => {
  const navigate = useNavigate();

  const handleClick = onClick ?? (() => navigate("/"));

  return (
    <h1
      className={twMerge(
        "whitespace-nowrap cursor-pointer select-none",
        className,
      )}
      onClick={handleClick}
    >
      DailyHands
    </h1>
  );
};

export default NavbarIslandLogo;
