import React from "react";
import { Activity, ChevronLeft, Layers } from "lucide-react";
import type { AgentId, AgentState, QueueState } from "../types";

interface ActiveAgentsHudProps {
  agents: AgentState[];
  queue: QueueState;
  selectedAgentId: AgentId | null;
  onSelectAgent: (id: AgentId) => void;
  onCollapse?: () => void;
}

function MiniSparkline({
  values,
  color,
  latencyMs,
}: {
  values: number[];
  color: string;
  latencyMs: number | null;
}) {
  if (values.length < 2) {
    return (
      <span className="text-[10px] font-mono text-slate-500 tabular-nums shrink-0">
        {latencyMs !== null ? `${latencyMs}ms` : "standby"}
      </span>
    );
  }
  const w = 64;
  const h = 18;
  const step = w / (values.length - 1);
  const path = values
    .map((v, idx) => {
      const x = (idx * step).toFixed(1);
      const y = (h - Math.max(0.05, Math.min(1, v)) * (h - 4) - 2).toFixed(1);
      return `${idx === 0 ? "M" : "L"}${x},${y}`;
    })
    .join(" ");

  return (
    <svg width={w} height={h} className="shrink-0 overflow-visible">
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.9}
      />
    </svg>
  );
}

export const ActiveAgentsHud: React.FC<ActiveAgentsHudProps> = ({
  agents,
  queue,
  selectedAgentId,
  onSelectAgent,
  onCollapse,
}) => {
  return (
    <aside className="w-[248px] 2xl:w-[268px] shrink-0 h-full glass-panel rounded-2xl flex flex-col overflow-hidden shadow-2xl">
      <div className="px-3.5 py-2.5 border-b border-slate-400/15 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity className="w-3.5 h-3.5 text-[#00E5FF]" />
          <h2 className="font-display text-[11px] font-bold tracking-[0.14em] uppercase text-slate-200">
            ACTIVE AGENTS
          </h2>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-mono text-slate-400 tabular-nums">
            {agents.filter((a) => a.status === "FIRING" || a.status === "RENDERING").length}/{agents.length} BUSY
          </span>
          {onCollapse && (
            <button
              type="button"
              onClick={onCollapse}
              aria-label="Fold Active Agents panel"
              title="Fold Active Agents panel"
              className="p-1 rounded-lg text-slate-400 hover:text-[#00E5FF] hover:bg-slate-800/80 transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 flex flex-col gap-2">
        {agents.map((agent) => {
          const isSelected = selectedAgentId === agent.id;
          const isBusy = agent.status === "FIRING" || agent.status === "RENDERING";
          const isError = agent.status === "ERROR";

          return (
            <button
              key={agent.id}
              type="button"
              onClick={() => onSelectAgent(agent.id)}
              className={`w-full text-left rounded-xl p-2.5 transition-all border ${
                isSelected
                  ? "bg-slate-800/85"
                  : "bg-[#060B16]/75 hover:bg-slate-900/80"
              }`}
              style={{
                borderColor: isSelected ? `${agent.color}70` : "rgba(148, 163, 184, 0.14)",
                boxShadow: isBusy ? `0 0 18px ${agent.color}22` : undefined,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${isBusy ? "animate-ping" : ""}`}
                    style={{
                      backgroundColor: isError ? "#EF4444" : agent.color,
                      boxShadow: `0 0 10px ${isError ? "#EF4444" : agent.color}`,
                    }}
                  />
                  <span className="font-display text-[10.5px] font-semibold text-slate-100 truncate">
                    {agent.name}
                  </span>
                </div>
                <span
                  className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded uppercase tracking-wider shrink-0"
                  style={{
                    backgroundColor: `${agent.color}1C`,
                    color: isError ? "#F87171" : agent.color,
                  }}
                >
                  {agent.status}
                </span>
              </div>

              <div className="mt-1.5 flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-slate-400 truncate">
                  {agent.telemetry}
                </span>
                <MiniSparkline values={agent.sparkline} color={agent.color} latencyMs={agent.latency_ms} />
              </div>

              {agent.sub_stages && agent.sub_stages.length > 0 && (
                <div className="mt-2 grid grid-cols-3 gap-1">
                  {agent.sub_stages.map((st) => (
                    <div
                      key={st.name}
                      className="rounded px-1.5 py-0.5 bg-[#04070F]/80 border border-slate-400/10 flex items-center gap-1 min-w-0"
                      title={`${st.name}: ${st.detail}`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          st.status === "ACTIVE" ? "animate-pulse" : ""
                        }`}
                        style={{
                          backgroundColor:
                            st.status === "ERROR"
                              ? "#EF4444"
                              : st.status === "DONE" || st.status === "ACTIVE"
                              ? agent.color
                              : "rgba(148, 163, 184, 0.35)",
                        }}
                      />
                      <span className="text-[9px] font-mono text-slate-400 truncate">
                        {st.name.split(" ")[0]}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Render Queue Depth Footer */}
      <div className="px-3.5 py-2.5 border-t border-slate-400/15 bg-[#050914]/90 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400">
          <Layers className="w-3.5 h-3.5 text-[#F43F5E]" />
          <span>Queue:</span>
        </div>
        <span className="text-[11px] font-mono font-semibold text-slate-200 tabular-nums">
          {queue.active} active, {queue.pending} pending
        </span>
      </div>
    </aside>
  );
};
