import React, { useState } from "react";
import { ChevronLeft, ChevronRight, Eye, EyeOff, Power } from "lucide-react";
import type {
  ActiveTab,
  AgentId,
  AgentState,
  PulseEvent,
  QueueState,
  RenderRecord,
  ScriptRecord,
  SessionUsage,
  SettingsData,
  TimerState,
} from "../types";
import { ActiveAgentsHud } from "./ActiveAgentsHud";
import { NeuralCanvas } from "./NeuralCanvas";
import { SessionUsageHud } from "./SessionUsageHud";

interface NeuralCoreViewProps {
  agents: AgentState[];
  pulses: PulseEvent[];
  session: SessionUsage;
  queue: QueueState;
  timers: TimerState;
  scripts: ScriptRecord[];
  renders: RenderRecord[];
  settings: SettingsData | null;
  resetPulseKey: number;
  triggeringIdea: boolean;
  triggeringJudge: boolean;
  onRequestToggleHub: () => void;
  onTriggerIdea: () => Promise<void>;
  onTriggerJudge: () => Promise<void>;
  onRenderScript: (scriptId: string) => Promise<void>;
  onNavigateTab: (tab: ActiveTab) => void;
}

export const NeuralCoreView: React.FC<NeuralCoreViewProps> = ({
  agents,
  pulses,
  session,
  queue,
  timers,
  scripts,
  renders,
  settings,
  resetPulseKey,
  triggeringIdea,
  triggeringJudge,
  onRequestToggleHub,
  onTriggerIdea,
  onTriggerJudge,
  onRenderScript,
  onNavigateTab,
}) => {
  const [selectedAgentId, setSelectedAgentId] = useState<AgentId | null>(null);
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);

  const bothHidden = leftCollapsed && rightCollapsed;
  const busyCount = agents.filter((a) => a.status === "FIRING" || a.status === "RENDERING").length;

  return (
    <div className="relative flex-1 min-h-0 w-full flex gap-3 p-3 overflow-hidden">
      {/* Collapsible Left HUD Column */}
      {!leftCollapsed ? (
        <div className="shrink-0 h-full">
          <ActiveAgentsHud
            agents={agents}
            queue={queue}
            selectedAgentId={selectedAgentId}
            onSelectAgent={(id) => setSelectedAgentId(id === selectedAgentId ? null : id)}
            onCollapse={() => setLeftCollapsed(true)}
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setLeftCollapsed(false)}
          aria-label="Expand Active Agents panel"
          className="self-center shrink-0 glass-panel rounded-xl px-2 py-3.5 flex flex-col items-center gap-2 hover:border-[#00E5FF]/55 transition-all shadow-xl group"
        >
          <span className="w-2 h-2 rounded-full bg-[#00E5FF] shadow-[0_0_8px_#00E5FF]" />
          <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-[#00E5FF]" />
          <span className="text-[9px] font-mono font-bold tracking-widest uppercase text-slate-300 [writing-mode:vertical-rl] rotate-180">
            AGENTS · {busyCount}/{agents.length}
          </span>
        </button>
      )}

      {/* Center Exclusive Connectome Pane + Hero Command Dock */}
      <div className="relative flex-1 min-w-0 h-full overflow-hidden rounded-2xl">
        <NeuralCanvas
          agents={agents}
          pulses={pulses}
          session={session}
          queue={queue}
          timers={timers}
          scripts={scripts}
          renders={renders}
          settings={settings}
          triggeringIdea={triggeringIdea}
          triggeringJudge={triggeringJudge}
          selectedAgentId={selectedAgentId}
          onSelectAgent={setSelectedAgentId}
          onTriggerIdea={onTriggerIdea}
          onTriggerJudge={onTriggerJudge}
          onRenderScript={onRenderScript}
          onNavigateTab={onNavigateTab}
        />

        {/* Prominent Home-Page Activate / Deactivate Hero Command Dock */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 glass-panel rounded-2xl px-3.5 py-2 flex items-center gap-3 shadow-[0_12px_40px_rgba(2,6,23,0.85)] border border-slate-400/25 max-w-[calc(100%-24px)]">
          <div className="flex items-center gap-2 pl-1 shrink-0">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                session.active
                  ? "bg-emerald-400 shadow-[0_0_12px_#10B981] animate-pulse"
                  : "bg-slate-500"
              }`}
            />
            <div className="flex flex-col leading-none">
              <span className="text-[9px] font-mono uppercase tracking-[0.14em] text-slate-400">
                STUDIO STATUS
              </span>
              <span
                className={`text-xs font-mono font-bold mt-0.5 ${
                  session.active ? "text-emerald-300" : "text-slate-300"
                }`}
              >
                {session.active ? "ONLINE · 5M AUTO" : "STANDBY"}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onRequestToggleHub}
            data-testid="hero-hub-toggle"
            className={`flex items-center gap-2 px-5 py-2 rounded-xl font-display text-xs xl:text-sm font-bold tracking-wider uppercase transition-all hover:scale-[1.02] active:scale-[0.99] whitespace-nowrap shrink-0 ${
              session.active
                ? "bg-gradient-to-r from-rose-500 to-amber-500 text-[#04070F] shadow-[0_0_28px_rgba(244,63,94,0.48)] hover:brightness-110"
                : "bg-gradient-to-r from-[#00E5FF] to-emerald-400 text-[#04070F] shadow-[0_0_28px_rgba(0,229,255,0.48)] hover:brightness-110"
            }`}
          >
            <Power className="w-4 h-4 stroke-[2.5]" />
            <span>{session.active ? "DEACTIVATE HUB" : "ACTIVATE HUB"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !bothHidden;
              setLeftCollapsed(next);
              setRightCollapsed(next);
            }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#050914]/85 hover:bg-slate-800/80 text-xs font-mono text-slate-300 hairline-border transition-colors whitespace-nowrap shrink-0"
            title={bothHidden ? "Show side HUD panels" : "Fold side HUD panels"}
          >
            {bothHidden ? <Eye className="w-3.5 h-3.5 text-[#00E5FF]" /> : <EyeOff className="w-3.5 h-3.5 text-slate-400" />}
            <span>{bothHidden ? "Show Panels" : "Hide Panels"}</span>
          </button>
        </div>
      </div>

      {/* Collapsible Right HUD Column */}
      {!rightCollapsed ? (
        <div className="shrink-0 h-full">
          <SessionUsageHud
            session={session}
            resetPulseKey={resetPulseKey}
            onCollapse={() => setRightCollapsed(true)}
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setRightCollapsed(false)}
          aria-label="Expand Session Usage panel"
          className="self-center shrink-0 glass-panel rounded-xl px-2 py-3.5 flex flex-col items-center gap-2 hover:border-[#A855F7]/55 transition-all shadow-xl group"
        >
          <span className="w-2 h-2 rounded-full bg-[#A855F7] shadow-[0_0_8px_#A855F7]" />
          <ChevronLeft className="w-4 h-4 text-slate-300 group-hover:text-[#A855F7]" />
          <span className="text-[9px] font-mono font-bold tracking-widest uppercase text-slate-300 [writing-mode:vertical-rl]">
            USAGE · {session.total_tokens.toLocaleString()}
          </span>
        </button>
      )}
    </div>
  );
};
