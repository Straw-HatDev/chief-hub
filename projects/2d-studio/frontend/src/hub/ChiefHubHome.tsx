import React from "react";
import { ArrowRight, Cpu, Film, FileText, FolderOpen, Play, Wifi, WifiOff } from "lucide-react";
import type {
  ActiveTab,
  HealthInfo,
  QueueState,
  RenderRecord,
  ScriptRecord,
  SessionUsage,
  TimerState,
} from "../types";
import { getProjectIcon } from "./ChiefHubSidebar";
import { HUB_PROJECTS, HUB_SECTIONS, type HubProjectId, type HubProjectStatus } from "./projects";

interface ChiefHubHomeProps {
  wsConnected: boolean;
  health: HealthInfo | null;
  session: SessionUsage;
  timers: TimerState;
  queue: QueueState;
  scripts: ScriptRecord[];
  renders: RenderRecord[];
  hubProjects: HubProjectStatus[];
  onOpenProject: (projectId: HubProjectId, initialTab?: ActiveTab) => void;
}

function formatMMSS(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

export const ChiefHubHome: React.FC<ChiefHubHomeProps> = ({
  wsConnected,
  health,
  session,
  timers,
  queue,
  scripts,
  renders,
  hubProjects,
  onOpenProject,
}) => {
  const unbuiltCount = scripts.filter((s) => s.status === "unbuilt").length;
  const latestRender = renders[0] || null;
  const statusById = new Map(hubProjects.map((p) => [p.id, p]));

  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-6 md:p-8 bg-[#04070F]">
      <div className="max-w-6xl mx-auto space-y-7">
        {/* Clean Factual Hub Header */}
        <div className="glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#00E5FF]">
              CHIEF HUB · {HUB_PROJECTS.length} PROJECTS
            </span>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-100 mt-1">
              Home
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              All studios, web apps, 3D scenes, and extensions unified in one workspace.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {health && (
              <>
                <span className="px-2.5 py-1 rounded-full text-[10px] font-mono bg-slate-800/80 border border-slate-600/35 text-slate-300">
                  Python {health.python_version}
                </span>
                <span
                  className={`px-2.5 py-1 rounded-full text-[10px] font-mono border ${
                    health.ffmpeg_ok
                      ? "bg-emerald-500/10 border-emerald-400/30 text-emerald-300"
                      : "bg-rose-500/10 border-rose-400/30 text-rose-300"
                  }`}
                >
                  {health.ffmpeg_ok ? "FFmpeg OK" : "FFmpeg Missing"}
                </span>
                <span className="px-2.5 py-1 rounded-full text-[10px] font-mono bg-slate-800/80 border border-slate-600/35 text-slate-300">
                  {health.sqlite_wal ? "SQLite WAL" : "SQLite"}
                </span>
              </>
            )}

            <div
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-mono font-semibold border ${
                wsConnected
                  ? "bg-emerald-500/10 border-emerald-400/30 text-emerald-300"
                  : "bg-amber-500/10 border-amber-400/30 text-amber-300"
              }`}
            >
              {wsConnected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              {wsConnected ? "WS LIVE" : "SYNCING"}
            </div>
          </div>
        </div>

        {/* Grouped Project Sections */}
        {HUB_SECTIONS.map((sec) => {
          const sectionProjects = HUB_PROJECTS.filter((p) => p.section === sec.id);
          return (
            <section key={sec.id} className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="font-display text-xs font-bold uppercase tracking-[0.16em] text-slate-400">
                  {sec.label} ({sectionProjects.length})
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sectionProjects.map((proj) => {
                  const live = statusById.get(proj.id);

                  if (proj.id === "2d-studio") {
                    return (
                      <div
                        key={proj.id}
                        className="md:col-span-2 glass-panel rounded-2xl p-5 border border-slate-400/20 hover:border-[#00E5FF]/45 transition-all flex flex-col justify-between gap-4"
                      >
                        <div className="flex flex-col sm:flex-row gap-4 justify-between">
                          <div className="flex-1 space-y-3.5 min-w-0">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-400/35 flex items-center justify-center shrink-0">
                                  {getProjectIcon(proj.id, "w-5 h-5", { color: proj.accentColor })}
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <h3 className="font-display text-lg font-bold text-slate-100">
                                      {proj.name}
                                    </h3>
                                    <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-cyan-500/15 text-[#00E5FF] border border-cyan-400/30">
                                      {proj.badge}
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-400 mt-0.5">{proj.subtitle}</p>
                                </div>
                              </div>

                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase shrink-0 border ${
                                  session.active
                                    ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/40"
                                    : "bg-slate-800/80 text-slate-300 border-slate-600/35"
                                }`}
                              >
                                <span
                                  className={`w-2 h-2 rounded-full ${
                                    session.active
                                      ? "bg-emerald-400 shadow-[0_0_8px_#10B981] animate-pulse"
                                      : "bg-slate-500"
                                  }`}
                                />
                                {session.active ? "ONLINE" : "STANDBY"}
                              </span>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
                              <div className="rounded-xl bg-[#050914]/90 p-2.5 hairline-border">
                                <span className="text-[10px] text-slate-400 block">Scripts</span>
                                <span className="text-sm font-bold text-slate-100 tabular-nums mt-0.5 block">
                                  {scripts.length}{" "}
                                  <span className="text-[10px] font-normal text-blue-300">
                                    ({unbuiltCount} unbuilt)
                                  </span>
                                </span>
                              </div>
                              <div className="rounded-xl bg-[#050914]/90 p-2.5 hairline-border">
                                <span className="text-[10px] text-slate-400 block">Renders</span>
                                <span className="text-sm font-bold text-emerald-300 tabular-nums mt-0.5 block">
                                  {renders.length} MP4s
                                </span>
                              </div>
                              <div className="rounded-xl bg-[#050914]/90 p-2.5 hairline-border">
                                <span className="text-[10px] text-slate-400 block">Queue</span>
                                <span className="text-sm font-bold text-slate-100 tabular-nums mt-0.5 block">
                                  {queue.active} act / {queue.pending} q
                                </span>
                              </div>
                              <div className="rounded-xl bg-[#050914]/90 p-2.5 hairline-border">
                                <span className="text-[10px] text-slate-400 block">5m Schedule</span>
                                <span className="text-[11px] font-bold text-cyan-300 tabular-nums mt-1 block">
                                  {formatMMSS(timers.next_script_sec)} / {formatMMSS(timers.next_judge_sec)}
                                </span>
                              </div>
                            </div>
                          </div>

                          {latestRender && (
                            <button
                              type="button"
                              onClick={() => onOpenProject(proj.id, "renders")}
                              title={`Open latest render: ${latestRender.title}`}
                              className="w-24 shrink-0 self-start rounded-xl overflow-hidden bg-[#040812] border border-slate-500/30 hover:border-emerald-400/60 transition-all group"
                            >
                              <div className="aspect-[9/16] relative">
                                <img
                                  src={latestRender.thumb_url}
                                  alt={latestRender.title}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent p-1.5 text-left">
                                  <span className="text-[8px] font-mono text-emerald-300 block uppercase">
                                    LATEST MP4
                                  </span>
                                  <span className="text-[9px] font-medium text-slate-100 line-clamp-1">
                                    {latestRender.title}
                                  </span>
                                </div>
                              </div>
                            </button>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-400/15">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenProject(proj.id, "neural")}
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#050914]/90 hover:bg-slate-800 text-[11px] font-mono text-slate-300 hairline-border transition-colors"
                            >
                              <Cpu className="w-3 h-3 text-[#00E5FF]" />
                              Neural Net
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenProject(proj.id, "vault")}
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#050914]/90 hover:bg-slate-800 text-[11px] font-mono text-slate-300 hairline-border transition-colors"
                            >
                              <FileText className="w-3 h-3 text-[#3B82F6]" />
                              Vault ({scripts.length})
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenProject(proj.id, "renders")}
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#050914]/90 hover:bg-slate-800 text-[11px] font-mono text-slate-300 hairline-border transition-colors"
                            >
                              <Film className="w-3 h-3 text-[#10B981]" />
                              Renders ({renders.length})
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => onOpenProject(proj.id, "neural")}
                            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#00E5FF] text-[#04070F] text-xs font-display font-bold tracking-wider uppercase hover:brightness-110 shadow-[0_0_20px_rgba(0,229,255,0.28)] transition-all"
                          >
                            <span>Open 2D Studio</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  }

                  const titanicHero =
                    proj.id === "titanic-blender" ? live?.extra?.renders?.[0] : undefined;

                  return (
                    <div
                      key={proj.id}
                      className="glass-panel rounded-2xl p-5 border border-slate-400/20 hover:border-slate-300/35 transition-all flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border"
                              style={{
                                backgroundColor: `${proj.accentColor}16`,
                                borderColor: `${proj.accentColor}45`,
                              }}
                            >
                              {getProjectIcon(proj.id, "w-4.5 h-4.5", { color: proj.accentColor })}
                            </div>
                            <div className="min-w-0">
                              <h3 className="font-display text-base font-bold text-slate-100 truncate">
                                {proj.name}
                              </h3>
                              <span
                                className="inline-block text-[9px] font-mono font-bold px-1.5 py-0.5 rounded mt-0.5"
                                style={{
                                  backgroundColor: `${proj.accentColor}18`,
                                  color: proj.accentColor,
                                }}
                              >
                                {proj.badge}
                              </span>
                            </div>
                          </div>

                          {live?.runnable && (
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-mono font-bold uppercase shrink-0 border ${
                                live.running
                                  ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/40"
                                  : "bg-slate-800/80 text-slate-400 border-slate-600/35"
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  live.running ? "bg-emerald-400 animate-pulse" : "bg-slate-500"
                                }`}
                              />
                              {live.running ? `PORT ${live.port}` : "STOPPED"}
                            </span>
                          )}
                        </div>

                        {titanicHero && (
                          <button
                            type="button"
                            onClick={() => onOpenProject(proj.id)}
                            className="w-full h-24 rounded-xl overflow-hidden bg-[#040812] border border-slate-500/25 hover:border-amber-400/50 transition-all"
                          >
                            <img
                              src={titanicHero.url}
                              alt={titanicHero.name}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        )}

                        <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                          {proj.subtitle}
                        </p>

                        <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                          <div className="rounded-lg bg-[#050914]/90 px-2.5 py-1.5 hairline-border flex items-center justify-between">
                            <span className="text-slate-500">Files</span>
                            <span className="text-slate-200 tabular-nums">
                              {live ? live.file_count : "—"}
                            </span>
                          </div>
                          <div className="rounded-lg bg-[#050914]/90 px-2.5 py-1.5 hairline-border flex items-center justify-between">
                            <span className="text-slate-500">Size</span>
                            <span className="text-slate-200 tabular-nums">
                              {live ? `${live.size_mb} MB` : "—"}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-400/15">
                        <span className="text-[10px] font-mono text-slate-500 truncate flex items-center gap-1">
                          <FolderOpen className="w-3 h-3 shrink-0" />
                          projects/{live?.folder || proj.id}
                        </span>

                        <button
                          type="button"
                          onClick={() => onOpenProject(proj.id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-display font-bold uppercase tracking-wider transition-all shrink-0 border hover:brightness-110"
                          style={{
                            backgroundColor: `${proj.accentColor}20`,
                            borderColor: `${proj.accentColor}55`,
                            color: proj.accentColor,
                          }}
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>Open</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
