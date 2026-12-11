import React, { useState } from "react";
import {
  Bot,
  Box,
  ChevronDown,
  ChevronRight,
  Clapperboard,
  Gamepad2,
  Home,
  PanelLeftClose,
  PanelLeftOpen,
  Radar,
  Ship,
  Timer,
  Wallet,
} from "lucide-react";
import type { QueueState, SessionUsage } from "../types";
import {
  HUB_PROJECTS,
  HUB_SECTIONS,
  type HubProjectId,
  type HubProjectStatus,
  type HubRoute,
  type HubSectionId,
} from "./projects";

interface ChiefHubSidebarProps {
  route: HubRoute;
  collapsed: boolean;
  wsConnected: boolean;
  session: SessionUsage;
  queue: QueueState;
  hubProjects: HubProjectStatus[];
  onToggleCollapse: () => void;
  onNavigateHome: () => void;
  onSelectProject: (projectId: HubProjectId) => void;
}

export function getProjectIcon(id: HubProjectId, className = "w-4 h-4 shrink-0", style?: React.CSSProperties) {
  switch (id) {
    case "2d-studio":
      return <Clapperboard className={className} style={style} />;
    case "3d-studio-character":
      return <Box className={className} style={style} />;
    case "titanic-blender":
      return <Ship className={className} style={style} />;
    case "cash-war":
      return <Wallet className={className} style={style} />;
    case "status-app":
      return <Radar className={className} style={style} />;
    case "live-drawing-game":
      return <Gamepad2 className={className} style={style} />;
    case "gta-countdown":
      return <Timer className={className} style={style} />;
    case "padrebot":
      return <Bot className={className} style={style} />;
  }
}

export const ChiefHubSidebar: React.FC<ChiefHubSidebarProps> = ({
  route,
  collapsed,
  wsConnected,
  session,
  queue,
  hubProjects,
  onToggleCollapse,
  onNavigateHome,
  onSelectProject,
}) => {
  const [openSections, setOpenSections] = useState<Record<HubSectionId, boolean>>({
    studios: true,
    apps: true,
    bots: true,
  });
  const isHome = route.view === "home";

  const statusById = new Map(hubProjects.map((p) => [p.id, p]));

  const toggleSection = (sec: HubSectionId) => {
    setOpenSections((prev) => ({ ...prev, [sec]: !prev[sec] }));
  };

  return (
    <aside
      className={`shrink-0 h-full bg-[#050814]/95 border-r border-slate-400/15 flex flex-col justify-between transition-all duration-200 select-none z-40 ${
        collapsed ? "w-[58px]" : "w-[220px]"
      }`}
    >
      <div className="flex-1 min-h-0 flex flex-col">
        {/* Brand Header */}
        <div className="h-[64px] shrink-0 px-3 border-b border-slate-400/15 flex items-center justify-between gap-2">
          {!collapsed && (
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#00E5FF]/25 to-[#A855F7]/25 border border-cyan-400/40 flex items-center justify-center shrink-0">
                <span className="font-display text-xs font-bold text-[#00E5FF]">CH</span>
              </div>
              <div className="flex flex-col leading-none min-w-0">
                <span className="font-display text-xs font-bold tracking-[0.12em] uppercase text-slate-100 truncate">
                  CHIEF HUB
                </span>
                <span className="text-[9px] font-mono text-slate-400 mt-0.5 truncate">
                  {HUB_PROJECTS.length} WORKSPACES
                </span>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand Chief Hub sidebar" : "Collapse Chief Hub sidebar"}
            title={collapsed ? "Expand Chief Hub sidebar" : "Collapse Chief Hub sidebar"}
            className={`p-1.5 rounded-lg text-slate-400 hover:text-[#00E5FF] hover:bg-slate-800/80 transition-colors ${
              collapsed ? "mx-auto" : ""
            }`}
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        {/* Scrollable Navigation Sections */}
        <div className="flex-1 min-h-0 overflow-y-auto p-2 space-y-3">
          {/* Top-level Home */}
          <div>
            <button
              type="button"
              onClick={onNavigateHome}
              title="Chief Hub Home"
              className={`w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-display font-semibold tracking-wide transition-all ${
                isHome
                  ? "bg-slate-800/95 text-[#00E5FF] shadow-[inset_0_0_0_1px_rgba(0,229,255,0.35)]"
                  : "text-slate-300 hover:text-slate-100 hover:bg-slate-800/50"
              } ${collapsed ? "justify-center px-0" : ""}`}
            >
              <Home className="w-4 h-4 shrink-0" />
              {!collapsed && <span>Home</span>}
            </button>
          </div>

          {/* Project Sections */}
          {HUB_SECTIONS.map((sec) => {
            const secProjects = HUB_PROJECTS.filter((p) => p.section === sec.id);
            const isOpen = openSections[sec.id];

            return (
              <div key={sec.id}>
                {!collapsed ? (
                  <button
                    type="button"
                    onClick={() => toggleSection(sec.id)}
                    className="w-full px-2.5 pb-1.5 flex items-center justify-between text-[9.5px] font-mono font-bold uppercase tracking-[0.14em] text-slate-400 hover:text-slate-200 transition-colors"
                  >
                    <span>
                      {sec.label} ({secProjects.length})
                    </span>
                    {isOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                    )}
                  </button>
                ) : (
                  <div className="mx-2 my-1.5 border-t border-slate-400/15" />
                )}

                {(collapsed || isOpen) && (
                  <div className="space-y-1">
                    {secProjects.map((proj) => {
                      const isActive = route.view === "project" && route.projectId === proj.id;
                      const live = statusById.get(proj.id);
                      const is2D = proj.id === "2d-studio";
                      const isOnline = is2D ? session.active : Boolean(live?.running);
                      const isRendering = is2D && queue.active > 0;

                      return (
                        <button
                          key={proj.id}
                          type="button"
                          onClick={() => onSelectProject(proj.id)}
                          title={`${proj.name} — ${
                            is2D ? (session.active ? "ONLINE" : "STANDBY") : live?.running ? "RUNNING" : proj.badge
                          }`}
                          className={`relative w-full flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-xs font-display font-medium transition-all ${
                            isActive
                              ? "bg-slate-800/95 text-slate-100 shadow-[inset_0_0_0_1px_rgba(0,229,255,0.35)]"
                              : "text-slate-300 hover:text-slate-100 hover:bg-slate-800/50"
                          } ${collapsed ? "justify-center px-0 py-2" : ""}`}
                        >
                          {isActive && !collapsed && (
                            <span
                              className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full"
                              style={{ backgroundColor: proj.accentColor }}
                            />
                          )}
                          <div className="flex items-center gap-2 min-w-0">
                            {getProjectIcon(proj.id, "w-4 h-4 shrink-0", {
                              color: isActive ? proj.accentColor : "#94A3B8",
                            })}
                            {!collapsed && <span className="truncate">{proj.name}</span>}
                          </div>

                          {!collapsed ? (
                            <div className="flex items-center gap-1.5 shrink-0">
                              {isRendering && (
                                <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300">
                                  {queue.active}
                                </span>
                              )}
                              {(is2D || live?.runnable) && (
                                <span
                                  className={`w-2 h-2 rounded-full ${
                                    isOnline
                                      ? "bg-emerald-400 shadow-[0_0_8px_#10B981] animate-pulse"
                                      : "bg-slate-600"
                                  }`}
                                />
                              )}
                            </div>
                          ) : (
                            (is2D || live?.runnable) && (
                              <span
                                className={`absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full ${
                                  isOnline ? "bg-emerald-400" : "bg-slate-600"
                                }`}
                              />
                            )
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Live Status Footer */}
      <div className="p-2.5 border-t border-slate-400/15 shrink-0">
        {!collapsed ? (
          <div className="rounded-xl bg-[#070C1A] p-2.5 hairline-border space-y-1 text-[10px] font-mono">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Backend</span>
              <span className={wsConnected ? "text-emerald-300" : "text-amber-300"}>
                {wsConnected ? "WS LIVE" : "SYNCING"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">2D Studio</span>
              <span className={session.active ? "text-emerald-300" : "text-slate-400"}>
                {session.active ? "ONLINE" : "STANDBY"}
              </span>
            </div>
          </div>
        ) : (
          <div className="flex justify-center py-1" title={wsConnected ? "WS LIVE" : "SYNCING"}>
            <span
              className={`w-2 h-2 rounded-full ${
                wsConnected ? "bg-emerald-400 shadow-[0_0_8px_#10B981]" : "bg-amber-400"
              }`}
            />
          </div>
        )}
      </div>
    </aside>
  );
};
