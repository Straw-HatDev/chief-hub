"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  Crown,
  Lightbulb,
  Plus,
  Scale,
} from "lucide-react";
import { useCashWar } from "@/components/CashWarProvider";

export default function RulesPage() {
  const { openCreateModal } = useCashWar();

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Header */}
      <section className="rounded-3xl border border-amber-400/25 bg-gradient-to-br from-[#17130a] via-[#0d121f] to-[#080b13] p-5 sm:p-9">
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-400/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-amber-300">
          <Scale className="h-3.5 w-3.5" />
          Cash War Charter
        </div>
        <h1 className="font-display mt-3 text-2xl font-black uppercase tracking-tight text-white sm:text-5xl">
          The Official Rules
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
          Luke vs. Dylan. Pure British Pounds (£). Only money earned by
          figuring things out yourself counts toward the Cash War Crown.
        </p>
      </section>

      {/* Two Official Rules */}
      <section
        aria-label="Official Cash War Rules"
        className="grid grid-cols-1 gap-5 md:grid-cols-2"
      >
        {/* Rule 1 */}
        <article className="rounded-3xl border border-rose-400/25 bg-gradient-to-br from-[#190d14] via-[#0d121f] to-[#080b13] p-5 sm:p-7">
          <div className="mb-4 flex items-center justify-between">
            <span className="rounded-full border border-rose-400/35 bg-rose-400/15 px-3 py-1 text-xs font-extrabold uppercase tracking-[0.16em] text-rose-200">
              Rule 1
            </span>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-rose-400/30 bg-rose-400/10 text-rose-300">
              <Ban className="h-5 w-5" />
            </div>
          </div>

          <h2 className="font-display text-2xl font-bold text-white">
            No Jobs &amp; No Trading
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Money earned from a regular job, wages, salary, or any form of
            stock, forex, or crypto trading does not count.
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            {[
              "No Hourly Wages",
              "No Salaries",
              "No Stocks",
              "No Forex",
              "No Crypto Trading",
            ].map((tag) => (
              <span
                key={tag}
                className="rounded-lg border border-rose-400/20 bg-rose-500/10 px-2.5 py-1 text-xs font-semibold text-rose-200/90"
              >
                ✕ {tag}
              </span>
            ))}
          </div>
        </article>

        {/* Rule 2 */}
        <article className="rounded-3xl border border-emerald-400/30 bg-gradient-to-br from-[#0b1b17] via-[#0d121f] to-[#080b13] p-5 sm:p-7">
          <div className="mb-4 flex items-center justify-between">
            <span className="rounded-full border border-emerald-400/35 bg-emerald-400/15 px-3 py-1 text-xs font-extrabold uppercase tracking-[0.16em] text-emerald-200">
              Rule 2
            </span>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-emerald-400/30 bg-emerald-400/10 text-emerald-300">
              <Lightbulb className="h-5 w-5" />
            </div>
          </div>

          <h2 className="font-display text-2xl font-bold text-white">
            Earned by Figuring Stuff Out Yourself
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Every entry must come from independent problem-solving—building
            something, freelancing/creating from scratch, reselling/flipping
            through research, or launching a hustle you figured out on your own.
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            {[
              "Building Products",
              "Freelancing from Scratch",
              "Reselling & Flipping",
              "Original Side Hustles",
            ].map((tag) => (
              <span
                key={tag}
                className="rounded-lg border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-200"
              >
                ✓ {tag}
              </span>
            ))}
          </div>
        </article>
      </section>

      {/* How Scoring Works */}
      <section
        aria-label="How Scoring Works"
        className="rounded-3xl border border-white/10 bg-[#0d121f]/90 p-5 sm:p-8"
      >
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-amber-400/35 bg-amber-400/10 text-amber-300">
            <Crown className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
              How Scoring Works
            </h2>
            <p className="text-xs text-slate-400 sm:text-sm">
              Simple weekly Sunday check-ins with full transparency
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              step: "01",
              title: "Sunday Check-In (NI Time)",
              desc: "Submissions open exclusively on Sundays in Northern Ireland time (00:00–23:59 Europe/London) so both brothers log their weekly £ haul together.",
            },
            {
              step: "02",
              title: "Log Amount & Proof Note",
              desc: "Click Log Sunday Update, enter the exact £ amount, and write how you figured it out so both brothers can verify it follows Rules 1 & 2.",
            },
            {
              step: "03",
              title: "Live Crown & Momentum",
              desc: "Running totals, the tug-of-war bar, the weekly chart, and the 1st-place Current Leader crown update immediately—no passwords required.",
            },
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-2xl border border-white/10 bg-[#070a12]/80 p-5"
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="font-mono-num text-xs font-bold tracking-[0.2em] text-amber-300">
                  STEP {item.step}
                </span>
                <CheckCircle2 className="h-4 w-4 text-amber-300/70" />
              </div>
              <h3 className="font-display text-base font-bold text-white">
                {item.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-400 sm:text-sm">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#0d121f]/70 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Link
          href="/"
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-white/30 hover:bg-white/5 sm:w-auto"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Leaderboard
        </Link>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-500 px-5 py-2.5 text-sm font-extrabold text-slate-950 shadow-[0_0_24px_rgba(245,185,66,0.35)] transition hover:brightness-110 sm:w-auto"
        >
          <Plus className="h-4 w-4 stroke-[2.75]" />
          Log Sunday Update
        </button>
      </div>
    </div>
  );
}
