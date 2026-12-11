import React, { useEffect, useRef, useState } from "react";
import { ChevronRight, Clock, Cpu, Sparkles } from "lucide-react";
import type { SessionUsage } from "../types";

interface SessionUsageHudProps {
  session: SessionUsage;
  resetPulseKey: number;
  onCollapse?: () => void;
}

function formatHMS(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const hh = String(Math.floor(s / 3600)).padStart(2, "0");
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

function useAnimatedCounter(target: number, durationMs = 450): number {
  const [display, setDisplay] = useState(target);
  const prevRef = useRef(target);

  useEffect(() => {
    const startVal = prevRef.current;
    if (target === 0) {
      prevRef.current = 0;
      setDisplay(0);
      return;
    }
    if (startVal === target) return;

    const startTime = performance.now();
    let raf = 0;

    const step = (now: number) => {
      const p = Math.min(1, (now - startTime) / durationMs);
      const ease = 1 - Math.pow(1 - p, 3);
      const val = Math.round(startVal + (target - startVal) * ease);
      setDisplay(val);
      if (p < 1) {
        raf = requestAnimationFrame(step);
      } else {
        prevRef.current = target;
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs]);

  return display;
}

export const SessionUsageHud: React.FC<SessionUsageHudProps> = ({
  session,
  resetPulseKey,
  onCollapse,
}) => {
  const animatedTotal = useAnimatedCounter(session.total_tokens);
  const animatedPrompt = useAnimatedCounter(session.prompt_tokens);
  const animatedCompletion = useAnimatedCounter(session.completion_tokens);

  const totalAgentBurn = Math.max(1, session.idea_tokens + session.judge_tokens);
  const ideaPct = session.total_tokens > 0 ? Math.round((session.idea_tokens / totalAgentBurn) * 100) : 0;
  const judgePct = session.total_tokens > 0 ? 100 - ideaPct : 0;

  return (
    <aside className="relative w-[248px] 2xl:w-[268px] shrink-0 h-full glass-panel rounded-2xl flex flex-col overflow-hidden shadow-2xl">
      {/* Hard-reset cyan sweep overlay */}
      {resetPulseKey > 0 && (
        <div
          key={resetPulseKey}
          className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-r from-transparent via-cyan-400/25 to-transparent animate-cyan-sweep"
        />
      )}

      <div className="px-3.5 py-2.5 border-b border-slate-400/15 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Cpu className="w-3.5 h-3.5 text-[#A855F7]" />
          <h2 className="font-display text-[11px] font-bold tracking-[0.14em] uppercase text-slate-200">
            SESSION USAGE
          </h2>
        </div>
        <div className="flex items-center gap-1.5">
          <span
            className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded uppercase tracking-wider ${
              session.usage_mode === "GEMINI"
                ? "bg-cyan-500/15 text-[#00E5FF]"
                : session.usage_mode === "MIXED"
                ? "bg-violet-500/15 text-violet-300"
                : "bg-slate-700/70 text-slate-300"
            }`}
          >
            {session.usage_mode === "GEMINI" ? "GEMINI API" : session.usage_mode === "MIXED" ? "MIXED" : "LOCAL UNITS"}
          </span>
          {onCollapse && (
            <button
              type="button"
              onClick={onCollapse}
              aria-label="Fold Session Usage panel"
              title="Fold Session Usage panel"
              className="p-1 rounded-lg text-slate-400 hover:text-[#A855F7] hover:bg-slate-800/80 transition-colors"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 p-3.5 flex flex-col justify-between gap-3 overflow-y-auto">
        {/* Hero Digital Counter */}
        <div className="rounded-xl bg-[#050914]/90 p-3.5 hairline-border">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              Total Tokens Burned
            </span>
            <Sparkles className="w-3.5 h-3.5 text-[#00E5FF]" />
          </div>
          <div className="mt-1.5 font-mono text-3xl font-bold tracking-tight text-slate-50 tabular-nums">
            {animatedTotal.toLocaleString("en-US")}
          </div>
          <div className="mt-1 text-[10px] font-mono text-slate-500">
            {session.usage_mode === "FALLBACK"
              ? "Zero-key procedural compute units"
              : "Live Gemini usageMetadata + compute"}
          </div>

          {/* Stacked Color-Coded Burn Bar */}
          <div className="mt-3">
            <div className="flex items-center justify-between text-[10px] font-mono mb-1">
              <span className="text-[#00E5FF] tabular-nums">Idea: {session.idea_tokens.toLocaleString()}</span>
              <span className="text-[#A855F7] tabular-nums">Judge: {session.judge_tokens.toLocaleString()}</span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-800/90 overflow-hidden flex">
              <div
                className="h-full bg-[#00E5FF] transition-all duration-500"
                style={{ width: `${ideaPct}%` }}
              />
              <div
                className="h-full bg-[#A855F7] transition-all duration-500"
                style={{ width: `${judgePct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Clean Metric Grid */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-[#060B16]/80 p-2.5 hairline-border">
            <span className="text-[10px] font-mono uppercase text-slate-400 block">Prompt Tokens</span>
            <span className="mt-1 block font-mono text-sm font-bold text-slate-100 tabular-nums">
              {animatedPrompt.toLocaleString("en-US")}
            </span>
          </div>
          <div className="rounded-xl bg-[#060B16]/80 p-2.5 hairline-border">
            <span className="text-[10px] font-mono uppercase text-slate-400 block">Completion</span>
            <span className="mt-1 block font-mono text-sm font-bold text-slate-100 tabular-nums">
              {animatedCompletion.toLocaleString("en-US")}
            </span>
          </div>
          <div className="rounded-xl bg-[#060B16]/80 p-2.5 hairline-border">
            <span className="text-[10px] font-mono uppercase text-slate-400 block">Scripts Created</span>
            <span className="mt-1 block font-mono text-lg font-bold text-[#3B82F6] tabular-nums">
              {session.scripts_created}
            </span>
          </div>
          <div className="rounded-xl bg-[#060B16]/80 p-2.5 hairline-border">
            <span className="text-[10px] font-mono uppercase text-slate-400 block">Videos Rendered</span>
            <span className="mt-1 block font-mono text-lg font-bold text-[#10B981] tabular-nums">
              {session.videos_rendered}
            </span>
          </div>
        </div>

        {/* Live Session Uptime */}
        <div className="rounded-xl bg-[#050914]/90 p-3 hairline-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className={`w-4 h-4 ${session.active ? "text-emerald-400" : "text-slate-500"}`} />
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">
                Session Uptime
              </span>
              <span className="font-mono text-base font-bold text-slate-100 tabular-nums">
                {formatHMS(session.uptime_seconds)}
              </span>
            </div>
          </div>
          <span
            className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded uppercase ${
              session.active
                ? "bg-emerald-500/15 text-emerald-300 border border-emerald-400/30"
                : "bg-slate-800 text-slate-400 border border-slate-600/30"
            }`}
          >
            {session.active ? "ACTIVE" : "ZEROED"}
          </span>
        </div>
      </div>

      <div className="px-3.5 py-2 border-t border-slate-400/15 bg-[#050914]/90 text-[10px] font-mono text-slate-500 flex items-center justify-between">
        <span>Hard-Reset Policy</span>
        <span className="text-slate-400">Zero on Standby</span>
      </div>
    </aside>
  );
};
