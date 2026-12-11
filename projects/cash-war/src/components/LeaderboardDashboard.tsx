"use client";

import { useEffect, useMemo } from "react";
import { Database } from "lucide-react";
import type { StorageMode, SundayUpdateRecord } from "@/db/repository";
import { computeDashboardData } from "@/lib/format";
import { useCashWar } from "./CashWarProvider";
import { HeroBanner } from "./HeroBanner";
import { UpdateFeed } from "./UpdateFeed";
import { WeeklyChart } from "./WeeklyChart";

interface LeaderboardDashboardProps {
  initialUpdates: SundayUpdateRecord[];
  initialStorageMode: StorageMode;
}

export function LeaderboardDashboard({
  initialUpdates,
  initialStorageMode,
}: LeaderboardDashboardProps) {
  const { updates, storageMode, hydrated, hydrateInitialUpdates } =
    useCashWar();

  useEffect(() => {
    if (!hydrated) {
      hydrateInitialUpdates(initialUpdates, initialStorageMode);
    }
  }, [hydrated, initialUpdates, initialStorageMode, hydrateInitialUpdates]);

  const activeUpdates = hydrated ? updates : initialUpdates;
  const activeMode = hydrated ? storageMode : initialStorageMode;

  const summary = useMemo(
    () => computeDashboardData(activeUpdates),
    [activeUpdates]
  );

  return (
    <div className="space-y-6 sm:space-y-8">
      <HeroBanner summary={summary} />
      <WeeklyChart data={summary.chartSeries} />
      <UpdateFeed entries={summary.feedEntries} />

      {/* Subtle Storage Indicator */}
      <div className="flex items-center justify-center gap-2 text-center text-[11px] text-slate-500 sm:justify-end sm:text-right">
        <Database className="h-3.5 w-3.5 shrink-0 text-slate-500" />
        <span>
          Persistence:{" "}
          {activeMode === "neon"
            ? "Neon PostgreSQL (DATABASE_URL)"
            : "Local SQLite Fallback (set DATABASE_URL for Neon)"}
        </span>
      </div>
    </div>
  );
}
