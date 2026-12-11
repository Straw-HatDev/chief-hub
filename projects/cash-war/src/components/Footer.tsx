import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-14 border-t border-white/10 bg-[#05070c]/90">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-slate-400 sm:flex-row sm:px-6">
        <div className="flex items-center gap-2">
          <span className="font-display font-bold uppercase tracking-[0.14em] text-amber-300/90">
            Cash War
          </span>
          <span className="text-slate-600">•</span>
          <span>Luke vs. Dylan (£ GBP)</span>
        </div>

        <p className="font-medium tracking-wide text-slate-400">
          © Chief Logic
        </p>

        <div className="flex items-center gap-4">
          <Link href="/" className="transition hover:text-amber-300">
            Leaderboard
          </Link>
          <Link href="/rules" className="transition hover:text-amber-300">
            Official Rules
          </Link>
        </div>
      </div>
    </footer>
  );
}
