"use client";

import { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { TrendingUp } from "lucide-react";
import { formatGBP, formatSundayDate, type ChartPoint } from "@/lib/format";

interface WeeklyChartProps {
  data: ChartPoint[];
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    dataKey?: string;
    value?: number;
    payload?: ChartPoint;
  }>;
  mode: "cumulative" | "weekly";
}

function ChartTooltip({ active, payload, mode }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0 || !payload[0].payload) {
    return null;
  }

  const point = payload[0].payload;
  const lukeVal =
    mode === "cumulative" ? point.lukeCumulative : point.lukeWeekly;
  const dylanVal =
    mode === "cumulative" ? point.dylanCumulative : point.dylanWeekly;

  return (
    <div className="max-w-[200px] rounded-2xl border border-white/15 bg-[#090d18]/95 px-3 py-2.5 shadow-2xl backdrop-blur-md">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
        {formatSundayDate(point.date)}
      </p>
      <div className="space-y-1 text-xs">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-sky-300">
            <span className="h-2 w-2 rounded-full bg-sky-400" />
            Luke
          </span>
          <span className="font-mono-num font-bold text-white">
            {formatGBP(lukeVal)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Dylan
          </span>
          <span className="font-mono-num font-bold text-white">
            {formatGBP(dylanVal)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function WeeklyChart({ data }: WeeklyChartProps) {
  const [mode, setMode] = useState<"cumulative" | "weekly">("cumulative");

  return (
    <section
      aria-label="Weekly Earnings Progress"
      className="rounded-3xl border border-white/10 bg-[#0d121f]/90 p-4 sm:p-6"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-400/25 bg-amber-400/10 text-amber-300">
            <TrendingUp className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-white sm:text-xl">
              Weekly Progress (£)
            </h2>
            <p className="text-xs text-slate-400">
              {mode === "cumulative"
                ? "Cumulative earnings over Sunday check-ins"
                : "Amount earned each Sunday"}
            </p>
          </div>
        </div>

        <div className="grid w-full grid-cols-2 items-center rounded-xl border border-white/10 bg-[#070a12] p-1 text-xs font-semibold sm:flex sm:w-auto">
          <button
            type="button"
            onClick={() => setMode("cumulative")}
            className={`rounded-lg px-3 py-1.5 transition ${
              mode === "cumulative"
                ? "bg-amber-400/15 text-amber-300"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Cumulative
          </button>
          <button
            type="button"
            onClick={() => setMode("weekly")}
            className={`rounded-lg px-3 py-1.5 transition ${
              mode === "weekly"
                ? "bg-amber-400/15 text-amber-300"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Weekly
          </button>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="flex h-[240px] items-center justify-center rounded-2xl border border-dashed border-white/10 px-4 text-center text-sm text-slate-400 sm:h-[260px]">
          Log your first Sunday update to plot the momentum chart.
        </div>
      ) : (
        <div className="h-[240px] w-full sm:h-[320px]">
          <ResponsiveContainer width="100%" height="100%">
            {mode === "cumulative" ? (
              <AreaChart
                data={data}
                margin={{ top: 10, right: 8, left: -4, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="lukeFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="dylanFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#34d399" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#34d399" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.06)"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  stroke="#64748b"
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                  interval="preserveStartEnd"
                  minTickGap={20}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  stroke="#64748b"
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(value: number) => `£${value}`}
                  width={48}
                />
                <Tooltip content={<ChartTooltip mode="cumulative" />} />
                <Area
                  type="monotone"
                  dataKey="lukeCumulative"
                  name="Luke"
                  stroke="#38bdf8"
                  strokeWidth={3}
                  fill="url(#lukeFill)"
                  activeDot={{ r: 5, fill: "#38bdf8", stroke: "#06080e", strokeWidth: 2 }}
                />
                <Area
                  type="monotone"
                  dataKey="dylanCumulative"
                  name="Dylan"
                  stroke="#34d399"
                  strokeWidth={3}
                  fill="url(#dylanFill)"
                  activeDot={{ r: 5, fill: "#34d399", stroke: "#06080e", strokeWidth: 2 }}
                />
              </AreaChart>
            ) : (
              <BarChart
                data={data}
                margin={{ top: 10, right: 8, left: -4, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.06)"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  stroke="#64748b"
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                  interval="preserveStartEnd"
                  minTickGap={20}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  stroke="#64748b"
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(value: number) => `£${value}`}
                  width={48}
                />
                <Tooltip content={<ChartTooltip mode="weekly" />} />
                <Bar
                  dataKey="lukeWeekly"
                  name="Luke"
                  fill="#38bdf8"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="dylanWeekly"
                  name="Dylan"
                  fill="#34d399"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
