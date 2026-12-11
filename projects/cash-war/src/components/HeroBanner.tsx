"use client";

import { Crown, Flame, Swords } from "lucide-react";
import { formatGBP, type DashboardSummary } from "@/lib/format";

interface HeroBannerProps {
  summary: DashboardSummary;
}

export function HeroBanner({ summary }: HeroBannerProps) {
  const {
    lukeTotal,
    dylanTotal,
    lukeCount,
    dylanCount,
    lukeLatest,
    dylanLatest,
    leader,
    leadMargin,
    lukePct,
    dylanPct,
  } = summary;

  const isTie = leader === "Tie";
  const lukeLeading = leader === "Luke";
  const dylanLeading = leader === "Dylan";

  const lukeRank = isTie ? "T-1st" : lukeLeading ? "1st" : "2nd";
  const dylanRank = isTie ? "T-1st" : dylanLeading ? "1st" : "2nd";

  return (
    <section aria-label="Head-to-Head Standings" className="space-y-5">
      {/* Top Lead Margin Callout */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300/90">
            Live Arena Standings
          </p>
          <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Luke vs. Dylan
          </h1>
        </div>

        <div
          className={`inline-flex max-w-full items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-bold tracking-wide sm:px-4 sm:text-sm ${
            isTie
              ? "border-white/20 bg-white/5 text-slate-200"
              : "border-amber-400/45 bg-amber-400/12 text-amber-200 shadow-[0_0_24px_rgba(245,185,66,0.2)]"
          }`}
        >
          {isTie ? (
            <>
              <Swords className="h-4 w-4 shrink-0 text-amber-300" />
              <span>Dead Heat — Tied at {formatGBP(lukeTotal)}</span>
            </>
          ) : (
            <>
              <Crown className="h-4 w-4 shrink-0 text-amber-300" />
              <span>
                {leader} is winning by{" "}
                <strong className="font-mono-num text-amber-300">
                  {formatGBP(leadMargin)}
                </strong>
              </span>
            </>
          )}
        </div>
      </div>

      {/* Side-by-Side Brother Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
        {/* Luke Card */}
        <article
          className={`relative overflow-hidden rounded-3xl border p-5 transition-all sm:p-6 ${
            lukeLeading
              ? "leader-gold-glow border-amber-400/70 bg-gradient-to-br from-[#1b160a] via-[#101829] to-[#0a101d]"
              : "border-sky-400/20 bg-gradient-to-br from-[#0e1526] to-[#090d17]"
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-2.5 sm:gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-sky-400/40 bg-sky-400/15 font-display text-lg font-black text-sky-300 sm:h-12 sm:w-12 sm:text-xl">
                L
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
                    Luke
                  </h2>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider ${
                      lukeLeading
                        ? "bg-amber-400 text-slate-950"
                        : "border border-white/15 bg-white/5 text-slate-300"
                    }`}
                  >
                    {lukeRank}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-400">
                  {lukeCount} Sunday {lukeCount === 1 ? "entry" : "entries"}
                </p>
              </div>
            </div>

            {lukeLeading && (
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-amber-300/60 bg-amber-400/15 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.08em] text-amber-200 shadow-[0_0_16px_rgba(245,185,66,0.3)] sm:gap-1.5 sm:px-3 sm:text-[11px] sm:tracking-[0.12em]">
                <Crown className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                Current Leader
              </span>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                All-Time Earned
              </p>
              <p className="font-mono-num mt-1 text-2xl font-bold tracking-tight text-white sm:text-4xl">
                {formatGBP(lukeTotal)}
              </p>
            </div>

            {lukeLatest !== null && (
              <div className="rounded-xl border border-sky-400/20 bg-sky-400/10 px-3 py-1.5 text-left sm:text-right">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-sky-300/80">
                  Latest Sunday
                </p>
                <p className="font-mono-num text-sm font-bold text-sky-200">
                  +{formatGBP(lukeLatest)}
                </p>
              </div>
            )}
          </div>
        </article>

        {/* Dylan Card */}
        <article
          className={`relative overflow-hidden rounded-3xl border p-5 transition-all sm:p-6 ${
            dylanLeading
              ? "leader-gold-glow border-amber-400/70 bg-gradient-to-br from-[#1b160a] via-[#0e1b1d] to-[#090e17]"
              : "border-emerald-400/20 bg-gradient-to-br from-[#0d191b] to-[#090d17]"
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-2.5 sm:gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-emerald-400/40 bg-emerald-400/15 font-display text-lg font-black text-emerald-300 sm:h-12 sm:w-12 sm:text-xl">
                D
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
                    Dylan
                  </h2>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider ${
                      dylanLeading
                        ? "bg-amber-400 text-slate-950"
                        : "border border-white/15 bg-white/5 text-slate-300"
                    }`}
                  >
                    {dylanRank}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-400">
                  {dylanCount} Sunday {dylanCount === 1 ? "entry" : "entries"}
                </p>
              </div>
            </div>

            {dylanLeading && (
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-amber-300/60 bg-amber-400/15 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.08em] text-amber-200 shadow-[0_0_16px_rgba(245,185,66,0.3)] sm:gap-1.5 sm:px-3 sm:text-[11px] sm:tracking-[0.12em]">
                <Crown className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                Current Leader
              </span>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                All-Time Earned
              </p>
              <p className="font-mono-num mt-1 text-2xl font-bold tracking-tight text-white sm:text-4xl">
                {formatGBP(dylanTotal)}
              </p>
            </div>

            {dylanLatest !== null && (
              <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-left sm:text-right">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300/80">
                  Latest Sunday
                </p>
                <p className="font-mono-num text-sm font-bold text-emerald-200">
                  +{formatGBP(dylanLatest)}
                </p>
              </div>
            )}
          </div>
        </article>
      </div>

      {/* Tug-of-War Progress Bar */}
      <div className="rounded-2xl border border-white/10 bg-[#0d121f]/90 p-4 sm:p-5">
        <div className="mb-2.5 flex items-center justify-between gap-2 text-[11px] font-semibold sm:text-xs">
          <div className="flex items-center gap-1.5 text-sky-300 sm:gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-sky-400 shadow-[0_0_8px_#38bdf8]" />
            <span>
              Luke{" "}
              <span className="font-mono-num text-slate-200">
                ({lukePct.toFixed(1)}%)
              </span>
            </span>
          </div>

          <div className="hidden items-center gap-1 text-[11px] uppercase tracking-[0.18em] text-amber-300/80 sm:flex">
            <Flame className="h-3.5 w-3.5" />
            <span>Tug of War</span>
          </div>

          <div className="flex items-center gap-1.5 text-emerald-300 sm:gap-2">
            <span>
              Dylan{" "}
              <span className="font-mono-num text-slate-200">
                ({dylanPct.toFixed(1)}%)
              </span>
            </span>
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
          </div>
        </div>

        <div className="relative flex h-4 w-full overflow-hidden rounded-full border border-white/10 bg-[#06080e] p-0.5">
          <div
            className="h-full rounded-l-full bg-gradient-to-r from-sky-600 via-sky-400 to-cyan-300 transition-all duration-700 ease-out"
            style={{ width: `${lukePct}%` }}
          />
          <div className="relative z-10 -mx-0.5 h-full w-1 shrink-0 rounded-full bg-amber-300 shadow-[0_0_12px_#fcd34d]" />
          <div
            className="h-full rounded-r-full bg-gradient-to-r from-emerald-300 via-emerald-400 to-emerald-600 transition-all duration-700 ease-out"
            style={{ width: `${dylanPct}%` }}
          />
        </div>
      </div>
    </section>
  );
}
