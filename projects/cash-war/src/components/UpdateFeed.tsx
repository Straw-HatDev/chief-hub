"use client";

import { useState } from "react";
import { Calendar, ChevronDown, History, Pencil, Trash2 } from "lucide-react";
import {
  formatGBP,
  formatSundayDate,
  type FeedUpdateEntry,
} from "@/lib/format";
import { useCashWar } from "./CashWarProvider";

interface UpdateFeedProps {
  entries: FeedUpdateEntry[];
}

type FilterTab = "All" | "Luke" | "Dylan";

export function UpdateFeed({ entries }: UpdateFeedProps) {
  const { openEditModal, refreshUpdates, showToast, openCreateModal } =
    useCashWar();

  const [isExpanded, setIsExpanded] = useState(false);
  const [filter, setFilter] = useState<FilterTab>("All");
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [confirmClearSamples, setConfirmClearSamples] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [clearingSamples, setClearingSamples] = useState(false);

  const hasSamples = entries.some((entry) => entry.isSample);
  const lukeCount = entries.filter((e) => e.brother === "Luke").length;
  const dylanCount = entries.filter((e) => e.brother === "Dylan").length;

  const filteredEntries = entries.filter((entry) => {
    if (filter === "All") return true;
    return entry.brother === filter;
  });

  const handleDelete = async (id: number) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/updates/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      setConfirmDeleteId(null);
      await refreshUpdates();
      showToast("Sunday entry deleted.");
    } catch (err) {
      console.error(err);
      showToast("Could not delete entry.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleClearSamples = async () => {
    setClearingSamples(true);
    try {
      const res = await fetch("/api/updates?scope=samples", {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Clear samples failed");
      setConfirmClearSamples(false);
      await refreshUpdates();
      showToast("Sample entries cleared.");
    } catch (err) {
      console.error(err);
      showToast("Could not clear sample entries.", "error");
    } finally {
      setClearingSamples(false);
    }
  };

  const tabs: Array<{ id: FilterTab; label: string; count: number }> = [
    { id: "All", label: "All Updates", count: entries.length },
    { id: "Luke", label: "Luke Only", count: lukeCount },
    { id: "Dylan", label: "Dylan Only", count: dylanCount },
  ];

  return (
    <section
      aria-label="Sunday Update Log and History Feed"
      className="overflow-hidden rounded-3xl border border-white/10 bg-[#0d121f]/90"
    >
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        aria-expanded={isExpanded}
        className="flex w-full items-center justify-between gap-3 p-4 text-left transition hover:bg-white/[0.025] sm:gap-4 sm:p-6"
      >
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/25 bg-amber-400/10 text-amber-300">
            <History className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold text-white sm:text-xl">
                Logs
              </h2>
              <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 font-mono-num text-xs font-bold text-slate-300">
                {entries.length} {entries.length === 1 ? "entry" : "entries"}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              {isExpanded
                ? "Click to collapse Sunday check-in history"
                : "Click to view Sunday check-in history"}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/10 bg-[#070a12] px-2.5 py-1.5 text-xs font-semibold text-amber-300 sm:gap-2 sm:px-3 sm:py-2">
          <span className="hidden sm:inline">
            {isExpanded ? "Hide Logs" : "Show Logs"}
          </span>
          <span className="sm:hidden">{isExpanded ? "Hide" : "Show"}</span>
          <ChevronDown
            className={`h-4 w-4 transition-transform duration-200 ${
              isExpanded ? "rotate-180" : ""
            }`}
          />
        </div>
      </button>

      {isExpanded && (
        <div className="border-t border-white/10 p-4 sm:p-6">
          {/* Filter Tabs & Optional Sample Cleanup */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {tabs.map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition sm:gap-2 sm:px-3.5 sm:py-2 sm:text-sm ${
                      active
                        ? "border-amber-400/50 bg-amber-400/15 text-amber-200"
                        : "border-white/10 bg-[#070a12] text-slate-400 hover:border-white/20 hover:text-white"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        active
                          ? "bg-amber-400/25 text-amber-100"
                          : "bg-white/5 text-slate-400"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {hasSamples && !confirmClearSamples && (
              <button
                type="button"
                onClick={() => setConfirmClearSamples(true)}
                className="rounded-xl border border-amber-400/25 bg-amber-400/5 px-3 py-1.5 text-xs font-semibold text-amber-200/90 transition hover:border-amber-400/50 hover:bg-amber-400/15"
              >
                Clear Sample Data
              </button>
            )}

            {hasSamples && confirmClearSamples && (
              <div className="flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-950/50 px-2.5 py-1 text-xs">
                <span className="text-amber-200">Remove samples?</span>
                <button
                  type="button"
                  disabled={clearingSamples}
                  onClick={handleClearSamples}
                  className="rounded-lg bg-amber-400 px-2 py-0.5 font-bold text-slate-950 hover:brightness-110"
                >
                  {clearingSamples ? "..." : "Yes"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearSamples(false)}
                  className="rounded-lg px-2 py-0.5 text-slate-300 hover:text-white"
                >
                  No
                </button>
              </div>
            )}
          </div>

      {/* Feed List */}
      {filteredEntries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 px-4 py-10 text-center">
          <p className="text-sm text-slate-300">
            No Sunday updates logged yet for this filter.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-3 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 transition hover:brightness-110"
          >
            Log First Sunday Update
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredEntries.map((entry) => {
            const isLuke = entry.brother === "Luke";
            const isConfirming = confirmDeleteId === entry.id;

            return (
              <article
                key={entry.id}
                className="group rounded-2xl border border-white/10 bg-[#070a12]/80 p-3.5 transition hover:border-white/20 sm:p-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                          isLuke
                            ? "border-sky-400/40 bg-sky-400/15 text-sky-200"
                            : "border-emerald-400/40 bg-emerald-400/15 text-emerald-200"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isLuke ? "bg-sky-400" : "bg-emerald-400"
                          }`}
                        />
                        {entry.brother}
                      </span>

                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
                        <Calendar className="h-3.5 w-3.5 text-slate-500" />
                        {formatSundayDate(entry.sundayDate)}
                      </span>

                      {entry.isSample && (
                        <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Sample
                        </span>
                      )}
                    </div>

                    <p className="break-words text-sm leading-relaxed text-slate-200">
                      {entry.note}
                    </p>
                  </div>

                  {/* Amounts + Edit/Delete Controls */}
                  <div className="flex shrink-0 items-center justify-between gap-4 border-t border-white/5 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                    <div className="sm:text-right">
                      <p className="font-mono-num text-lg font-bold text-amber-300 sm:text-xl">
                        +{formatGBP(entry.amount)}
                      </p>
                      <p className="font-mono-num text-xs text-slate-400">
                        Running Total: {formatGBP(entry.runningTotal)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(entry)}
                        aria-label={`Edit ${entry.brother} update from ${entry.sundayDate}`}
                        className="rounded-lg border border-white/10 bg-white/[0.04] p-2.5 text-slate-300 transition hover:border-amber-400/40 hover:bg-amber-400/10 hover:text-amber-200 sm:p-2"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>

                      {!isConfirming ? (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(entry.id)}
                          aria-label={`Delete ${entry.brother} update from ${entry.sundayDate}`}
                          className="rounded-lg border border-white/10 bg-white/[0.04] p-2.5 text-slate-300 transition hover:border-rose-400/40 hover:bg-rose-400/10 hover:text-rose-200 sm:p-2"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      ) : (
                        <div className="flex items-center gap-1 rounded-lg border border-rose-400/40 bg-rose-950/60 px-2 py-1 text-xs">
                          <button
                            type="button"
                            disabled={busyId === entry.id}
                            onClick={() => handleDelete(entry.id)}
                            className="font-bold text-rose-200 hover:text-white"
                          >
                            {busyId === entry.id ? "..." : "Delete"}
                          </button>
                          <span className="text-slate-500">/</span>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-slate-300 hover:text-white"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
        </div>
      )}
    </section>
  );
}
