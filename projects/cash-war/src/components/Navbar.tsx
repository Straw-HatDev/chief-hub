"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Crown, Plus, ScrollText, Trophy } from "lucide-react";
import { useCashWar } from "./CashWarProvider";

export function Navbar() {
  const pathname = usePathname();
  const { openCreateModal } = useCashWar();

  const navItems = [
    { href: "/", label: "Leaderboard", icon: Trophy },
    { href: "/rules", label: "Rules", icon: ScrollText },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#06080e]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-2.5 gap-y-2.5 px-3.5 py-2.5 sm:px-6 md:flex-nowrap md:gap-x-3 md:py-3">
        {/* Brand Logo */}
        <Link
          href="/"
          className="group order-1 flex min-w-0 shrink-0 items-center gap-2 sm:gap-2.5"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-amber-400/40 bg-gradient-to-br from-amber-300/20 via-amber-500/15 to-transparent shadow-[0_0_20px_rgba(245,185,66,0.2)] transition group-hover:border-amber-300/70 sm:h-9 sm:w-9">
            <Crown className="h-4 w-4 text-amber-300 sm:h-5 sm:w-5" />
          </div>
          <div className="leading-none">
            <span className="font-display block whitespace-nowrap bg-gradient-to-r from-amber-100 via-amber-300 to-amber-500 bg-clip-text text-base font-black uppercase tracking-[0.08em] text-transparent sm:text-xl sm:tracking-[0.12em]">
              Cash War
            </span>
            <span className="hidden text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400 sm:block">
              Luke vs. Dylan • £ GBP
            </span>
          </div>
        </Link>

        {/* Primary CTA */}
        <button
          type="button"
          onClick={openCreateModal}
          className="order-2 inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-500 px-3 py-2 text-xs font-extrabold text-slate-950 shadow-[0_0_24px_rgba(245,185,66,0.35)] transition hover:brightness-110 active:scale-[0.98] sm:px-4 sm:text-sm md:order-3"
        >
          <Plus className="h-3.5 w-3.5 shrink-0 stroke-[2.75] sm:h-4 sm:w-4" />
          <span className="sm:hidden">Log Sunday</span>
          <span className="hidden sm:inline">Log Sunday Update</span>
        </button>

        {/* Nav Links */}
        <nav
          aria-label="Primary Navigation"
          className="order-3 grid w-full grid-cols-2 items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1 md:order-2 md:ml-auto md:flex md:w-auto"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition sm:px-3.5 sm:text-sm ${
                  isActive
                    ? "bg-white/10 text-amber-300 shadow-inner"
                    : "text-slate-300 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
