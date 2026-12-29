import { Link } from "react-router";
import NavbarIsland from "~/components/NavbarIsland";
import DashboardProgress from "~/components/learn/DashboardProgress";
import WordMenuCard from "~/components/learn/WordMenuCard";
import { useAppContext } from "~/context/AppContext";
import { useSSRLocalStorage } from "~/hooks/useSSRLocalStorage";
import { getUnlockedSet } from "~/utils/learn";
import { createMeta } from "~/utils/meta";
import { SIGN_LIST } from "~/utils/signList";
import type { Route } from "./+types/dashboard";

export function meta({}: Route.MetaArgs) {
  return createMeta({ title: "Dashboard" });
}

export default function Dashboard() {
  const { learnedIds } = useAppContext();
  const unlocked = getUnlockedSet(learnedIds).length;
  const total = SIGN_LIST.length;

  const [recentIds] = useSSRLocalStorage<string[]>("recentlyLearnt", []);
  const recentWords = recentIds.flatMap((id) => {
    const sign = SIGN_LIST.find((s) => s.id === id);
    return sign ? [sign] : [];
  });

  return (
    <div className="min-h-dvh bg-base-300">
      <NavbarIsland isScrolled />

      <main className="min-h-dvh flex flex-col items-center justify-center gap-6 px-4 py-24">
        <DashboardProgress unlocked={unlocked} total={total} />

        {recentWords.length > 0 && (
          <WordMenuCard title="Recently learnt words" words={recentWords} />
        )}

        <Link to="/" className="btn btn-primary">
          Home
        </Link>
      </main>
    </div>
  );
}
