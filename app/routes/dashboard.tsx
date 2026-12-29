import { useEffect, useState, type CSSProperties } from "react";
import SlotCounter from "react-slot-counter";
import { Link } from "react-router";
import NavbarIsland from "~/components/NavbarIsland";
import { getStarterSet } from "~/utils/learn";
import { createMeta } from "~/utils/meta";
import { SIGN_LIST } from "~/utils/signList";
import type { Route } from "./+types/dashboard";

export function meta({}: Route.MetaArgs) {
  return createMeta({ title: "Dashboard" });
}

export default function Dashboard() {
  const unlocked = getStarterSet().length;
  const total = SIGN_LIST.length;
  const percent = (unlocked / total) * 100;

  const [isFilled, setIsFilled] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setIsFilled(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="min-h-dvh bg-base-300">
      <NavbarIsland isScrolled />

      <main className="min-h-dvh flex flex-col items-center justify-center gap-6 px-4">
        <span
          className="radial-progress text-primary"
          role="progressbar"
          aria-label="Words unlocked"
          aria-valuenow={unlocked}
          aria-valuemin={0}
          aria-valuemax={total}
          style={
            {
              "--value": isFilled ? percent : 0,
              "--size": "12rem",
              "--thickness": "8px",
              transition: "--radialprogress 1s ease-out",
            } as CSSProperties
          }
        >
          <SlotCounter
            value={unlocked}
            startValue={0}
            sequentialAnimationMode
            duration={1}
            containerClassName="text-4xl md:text-5xl font-bold"
          />
        </span>

        <p className="text-lg">
          {unlocked} of {total} words unlocked
        </p>

        <Link to="/" className="btn btn-primary">
          Home
        </Link>
      </main>
    </div>
  );
}
