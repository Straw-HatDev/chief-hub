import React from "react";
import { Cpu, Film, FileText, Settings, Play, Power, Wifi, WifiOff } from "lucide-react";
import type { ActiveTab, SessionUsage, TimerState } from "../types";

interface TopCommandBarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  wsConnected: boolean;
  session: SessionUsage;
  timers: TimerState;
  scriptCount: number;
  renderCount: number;
  triggeringIdea: boolean;
  triggeringJudge: boolean;
  onToggleHub: () => void;
  onTriggerIdea: () => void;
  onTriggerJudge: () => void;
}

function formatMMSS(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

function CountdownRing({
  label,
  secondsLeft,
  totalSeconds,
  color,
  busy,
  onTrigger,
}: {
  label: string;
  secondsLeft: number;
  totalSeconds: number;
  color: string;
  busy: boolean;
  onTrigger: () => void;
}) {
  const size = 30;
  const stroke = 2.5;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const pct = totalSeconds > 0 ? Math.max(0, Math.min(1, secondsLeft / totalSeconds)) : 0;
  const dashOffset = circ * (1 - pct);

  return (
    <div className="flex items-center gap-1.5 rounded-lg bg-[#0B1120]/85 px-2 py-1 hairline-border shrink-0">
      <div className="relative flex items-center justify-center w-[30px] h-[30px] shrink-0">
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="rgba(148, 163, 184, 0.16)"
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeDasharray={circ}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            style={{ transition: "stroke-dashoffset 0.5s linear" }}
          />
        </svg>
        <span
          className="absolute text-[9px] font-mono font-semibold tabular-nums"
          style={{ color }}
        >
          {Math.ceil(secondsLeft / 60)}m
        </span>
      </div>

      <div className="flex flex-col leading-tight min-w-[42px]">
        <span className="text-[8.5px] uppercase tracking-wider text-slate-400 font-medium whitespace-nowrap">
          {label}
        </span>
        <span className="text-[11px] font-mono font-semibold text-slate-100 tabular-nums">
          {formatMMSS(secondsLeft)}
        </span>
      </div>

      <button
        type="button"
        onClick={onTrigger}
        disabled={busy}
        className="flex items-center gap-0.5 rounded-md px-1.5 py-1 text-[9px] font-semibold uppercase tracking-wider transition-all border hover:brightness-125 disabled:opacity-50 whitespace-nowrap"
        style={{
          borderColor: `${color}55`,
          backgroundColor: `${color}18`,
          color,
        }}
        title={`Trigger ${label} immediately`}
      >
        <Play className="w-2.5 h-2.5 fill-current" />
        <span className="hidden 2xl:inline">{busy ? "Run..." : "Trigger Now"}</span>
        <span className="2xl:hidden">{busy ? "..." : "Run"}</span>
      </button>
    </div>
  );
}

export const TopCommandBar: React.FC<TopCommandBarProps> = ({
  activeTab,
  onTabChange,
  wsConnected,
  session,
  timers,
  scriptCount,
  renderCount,
  triggeringIdea,
  triggeringJudge,
  onToggleHub,
  onTriggerIdea,
  onTriggerJudge,
}) => {
  const navItems: { id: ActiveTab; label: string; shortLabel?: string; icon: React.ReactNode; badge?: number }[] = [
    { id: "neural", label: "NEURAL CORE", icon: <Cpu className="w-3.5 h-3.5" /> },
    { id: "vault", label: "SCRIPT VAULT", icon: <FileText className="w-3.5 h-3.5" />, badge: scriptCount },
    { id: "renders", label: "COMPLETED RENDERS", shortLabel: "RENDERS", icon: <Film className="w-3.5 h-3.5" />, badge: renderCount },
    { id: "settings", label: "SETTINGS", icon: <Settings className="w-3.5 h-3.5" /> },
  ];

  return (
    <header className="h-[64px] shrink-0 w-full bg-[#060B16]/95 backdrop-blur-md border-b border-slate-400/15 px-2.5 xl:px-3 flex items-center justify-between gap-1.5 xl:gap-2 z-30 overflow-hidden">
      {/* Left: Brand & WS Status */}
      <div className="flex items-center gap-1.5 xl:gap-2 shrink-0">
        <div className="relative flex items-center justify-center w-7 h-7 rounded-lg bg-cyan-500/10 border border-cyan-400/35">
          <span className="w-2 h-2 rounded-full bg-[#00E5FF] shadow-[0_0_12px_#00E5FF] animate-pulse" />
        </div>
        <div className="flex flex-col leading-none">
          <span className="font-display font-bold text-xs tracking-[0.1em] text-slate-100 uppercase whitespace-nowrap">
            2D STUDIO
          </span>
          <span className="hidden 2xl:block text-[9.5px] font-mono text-slate-400 tracking-wider mt-0.5">
            9:16 AUTONOMOUS ENGINE
          </span>
        </div>

        <div
          className={`hidden 2xl:flex items-center gap-1 rounded-full px-2 py-0.5 text-[9.5px] font-mono font-semibold border whitespace-nowrap ${
            wsConnected
              ? "bg-emerald-500/10 border-emerald-400/30 text-emerald-300"
              : "bg-amber-500/10 border-amber-400/30 text-amber-300"
          }`}
        >
          {wsConnected ? <Wifi className="w-2.5 h-2.5" /> : <WifiOff className="w-2.5 h-2.5" />}
          {wsConnected ? "WS LIVE" : "SYNCING"}
        </div>
      </div>

      {/* Center: Segmented Navigation */}
      <nav className="flex items-center bg-[#0B1120]/90 p-1 rounded-xl hairline-border gap-0.5 shrink-0">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`flex items-center gap-1 px-2 py-1.5 rounded-lg text-[10px] font-display font-semibold tracking-wider transition-all whitespace-nowrap ${
                isActive
                  ? "bg-slate-800/95 text-[#00E5FF] shadow-[inset_0_0_0_1px_rgba(0,229,255,0.35)]"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/40"
              }`}
            >
              {item.icon}
              {item.shortLabel ? (
                <>
                  <span className="hidden 2xl:inline">{item.label}</span>
                  <span className="2xl:hidden">{item.shortLabel}</span>
                </>
              ) : (
                <span>{item.label}</span>
              )}
              {typeof item.badge === "number" && (
                <span
                  className={`ml-0.5 px-1.5 py-0.2 rounded-full text-[9.5px] font-mono tabular-nums ${
                    isActive ? "bg-cyan-500/20 text-cyan-200" : "bg-slate-800 text-slate-400"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Right: Countdown Rings + Master Toggle */}
      <div className="flex items-center gap-1.5 shrink-0">
        <CountdownRing
          label="3x Scripts"
          secondsLeft={timers.next_script_sec}
          totalSeconds={timers.next_script_total}
          color="#00E5FF"
          busy={triggeringIdea}
          onTrigger={onTriggerIdea}
        />
        <CountdownRing
          label="5m Auto-Build"
          secondsLeft={timers.next_judge_sec}
          totalSeconds={timers.next_judge_total}
          color="#A855F7"
          busy={triggeringJudge}
          onTrigger={onTriggerJudge}
        />

        <button
          type="button"
          onClick={onToggleHub}
          className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-display font-bold tracking-wider uppercase transition-all border whitespace-nowrap shrink-0 ${
            session.active
              ? "bg-emerald-500/15 border-emerald-400/60 text-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.22)] hover:bg-emerald-500/25"
              : "bg-slate-800/80 border-slate-500/35 text-slate-300 hover:border-cyan-400/50 hover:text-cyan-200"
          }`}
        >
          <Power className={`w-3.5 h-3.5 ${session.active ? "text-emerald-400" : "text-slate-400"}`} />
          <div className="flex flex-col items-start leading-none">
            <span className="hidden 2xl:block text-[9px] text-slate-400 font-mono">ACTIVATE HUB</span>
            <span className="2xl:mt-0.5">{session.active ? "ONLINE" : "STANDBY"}</span>
          </div>
          <span
            className={`w-2 h-2 rounded-full ${
              session.active ? "bg-emerald-400 shadow-[0_0_8px_#10B981] animate-pulse" : "bg-slate-500"
            }`}
          />
        </button>
      </div>
    </header>
  );
};
