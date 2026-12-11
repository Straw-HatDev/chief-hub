import { useCallback, useEffect, useRef, useState } from "react";
import { CompletedRendersView } from "./components/CompletedRendersView";
import { HubConfirmModal } from "./components/HubConfirmModal";
import { NeuralCoreView } from "./components/NeuralCoreView";
import { RenderStage } from "./components/RenderStage";
import { ScriptVaultView } from "./components/ScriptVaultView";
import { SettingsView } from "./components/SettingsView";
import { TopCommandBar } from "./components/TopCommandBar";
import { ChiefHubHome } from "./hub/ChiefHubHome";
import { ChiefHubSidebar } from "./hub/ChiefHubSidebar";
import { ProjectWorkspaceView } from "./hub/ProjectWorkspaceView";
import {
  HUB_PROJECTS,
  parseHubHash,
  type HubProjectId,
  type HubProjectStatus,
  type HubRoute,
} from "./hub/projects";
import type {
  ActiveTab,
  AgentState,
  HealthInfo,
  PulseEvent,
  QueueState,
  RenderRecord,
  ScriptRecord,
  SessionUsage,
  SettingsData,
  TimerState,
} from "./types";

const INITIAL_SESSION: SessionUsage = {
  active: false,
  uptime_seconds: 0,
  total_tokens: 0,
  prompt_tokens: 0,
  completion_tokens: 0,
  idea_tokens: 0,
  judge_tokens: 0,
  usage_mode: "FALLBACK",
  scripts_created: 0,
  videos_rendered: 0,
};

const INITIAL_TIMERS: TimerState = {
  next_script_sec: 300,
  next_script_total: 300,
  next_judge_sec: 300,
  next_judge_total: 300,
  idea_batch_size: 3,
};

const INITIAL_QUEUE: QueueState = {
  active: 0,
  pending: 0,
  current_script_id: null,
};

export function App() {
  const isRenderMode =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("mode") === "render";

  if (isRenderMode) {
    return <RenderStage />;
  }

  return <CockpitApp />;
}

function CockpitApp() {
  const [hubRoute, setHubRoute] = useState<HubRoute>(() =>
    typeof window !== "undefined" ? parseHubHash(window.location.hash) : { view: "home" }
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [activeTab, setActiveTab] = useState<ActiveTab>("neural");
  const [wsConnected, setWsConnected] = useState(false);
  const [agents, setAgents] = useState<AgentState[]>([]);
  const [session, setSession] = useState<SessionUsage>(INITIAL_SESSION);
  const [timers, setTimers] = useState<TimerState>(INITIAL_TIMERS);
  const [queue, setQueue] = useState<QueueState>(INITIAL_QUEUE);
  const [pulses, setPulses] = useState<PulseEvent[]>([]);
  const [scripts, setScripts] = useState<ScriptRecord[]>([]);
  const [renders, setRenders] = useState<RenderRecord[]>([]);
  const [settings, setSettings] = useState<SettingsData | null>(null);
  const [health, setHealth] = useState<HealthInfo | null>(null);
  const [hubProjects, setHubProjects] = useState<HubProjectStatus[]>([]);
  const [resetPulseKey, setResetPulseKey] = useState(0);
  const [triggeringIdea, setTriggeringIdea] = useState(false);
  const [triggeringJudge, setTriggeringJudge] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [togglingHub, setTogglingHub] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4200);
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setHubRoute(parseHubHash(window.location.hash));
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const navigateHome = useCallback(() => {
    if (window.location.hash !== "#home") {
      window.location.hash = "#home";
    }
    setHubRoute({ view: "home" });
  }, []);

  const navigateProject = useCallback((projectId: HubProjectId, initialTab?: ActiveTab) => {
    const proj = HUB_PROJECTS.find((p) => p.id === projectId);
    const targetHash = proj?.hash || `#studio/${projectId}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setHubRoute({ view: "project", projectId });
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, []);

  const refreshHubProjects = useCallback(async () => {
    try {
      const res = await fetch("/api/hub/projects");
      if (res.ok) {
        setHubProjects(await res.json());
      }
    } catch {
      // ignore
    }
  }, []);

  const fetchInitialData = useCallback(async () => {
    try {
      const [stateRes, scriptsRes, rendersRes, settingsRes, healthRes, projectsRes] = await Promise.all([
        fetch("/api/state"),
        fetch("/api/scripts"),
        fetch("/api/renders"),
        fetch("/api/settings"),
        fetch("/api/health"),
        fetch("/api/hub/projects"),
      ]);
      if (stateRes.ok) {
        const snap = await stateRes.json();
        setAgents(snap.agents || []);
        setSession(snap.session || INITIAL_SESSION);
        setTimers(snap.timers || INITIAL_TIMERS);
        setQueue(snap.queue || INITIAL_QUEUE);
      }
      if (scriptsRes.ok) setScripts(await scriptsRes.json());
      if (rendersRes.ok) setRenders(await rendersRes.json());
      if (settingsRes.ok) setSettings(await settingsRes.json());
      if (healthRes.ok) setHealth(await healthRes.json());
      if (projectsRes.ok) setHubProjects(await projectsRes.json());
    } catch {
      // Backend might still be starting up; WS reconnect will sync
    }
  }, []);

  useEffect(() => {
    fetchInitialData();
    const id = window.setInterval(refreshHubProjects, 6000);
    return () => window.clearInterval(id);
  }, [fetchInitialData, refreshHubProjects]);

  useEffect(() => {
    let ws: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let disposed = false;

    const connect = () => {
      if (disposed) return;
      const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${proto}//${window.location.host}/ws/telemetry`;
      ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        setWsConnected(true);
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (!disposed) {
          reconnectTimer = window.setTimeout(connect, 1800);
        }
      };

      ws.onerror = () => {
        ws?.close();
      };

      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          const { type, data } = msg;

          if (type === "snapshot") {
            setAgents(data.agents || []);
            setSession(data.session || INITIAL_SESSION);
            setTimers(data.timers || INITIAL_TIMERS);
            setQueue(data.queue || INITIAL_QUEUE);
          } else if (type === "agent_update") {
            setAgents((prev) => prev.map((a) => (a.id === data.id ? data : a)));
          } else if (type === "pulse") {
            setPulses((prev) => [...prev.slice(-24), data]);
          } else if (type === "session_update") {
            setSession(data);
          } else if (type === "session_reset") {
            setSession(data);
            setResetPulseKey((k) => k + 1);
          } else if (type === "timer_tick") {
            setTimers({
              next_script_sec: data.next_script_sec,
              next_script_total: data.next_script_total,
              next_judge_sec: data.next_judge_sec,
              next_judge_total: data.next_judge_total,
              idea_batch_size: data.idea_batch_size,
            });
            if (typeof data.uptime_seconds === "number") {
              setSession((prev) => ({ ...prev, uptime_seconds: data.uptime_seconds }));
            }
          } else if (type === "queue_update") {
            setQueue(data);
          } else if (type === "script_created") {
            setScripts((prev) => [data, ...prev.filter((s) => s.id !== data.id)]);
          } else if (type === "script_updated") {
            setScripts((prev) => prev.map((s) => (s.id === data.id ? data : s)));
          } else if (type === "script_deleted") {
            setScripts((prev) => prev.filter((s) => s.id !== data.id));
          } else if (type === "render_completed") {
            setRenders((prev) => [data, ...prev.filter((r) => r.id !== data.id)]);
            showToast(`Render complete: ${data.title}`);
          } else if (type === "render_deleted") {
            setRenders((prev) => prev.filter((r) => r.id !== data.id));
          }
        } catch {
          // Ignore malformed frame
        }
      };
    };

    connect();
    return () => {
      disposed = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      ws?.close();
    };
  }, [showToast]);

  const handleRequestToggleHub = () => {
    setConfirmModalOpen(true);
  };

  const handleConfirmToggleHub = async () => {
    setTogglingHub(true);
    try {
      const endpoint = session.active ? "/api/hub/deactivate" : "/api/hub/activate";
      const res = await fetch(endpoint, { method: "POST" });
      if (res.ok) {
        const next = await res.json();
        setSession(next);
        setConfirmModalOpen(false);
        if (!next.active) {
          setResetPulseKey((k) => k + 1);
          showToast("2D Studio set to STANDBY — all session counters hard-reset to 0.");
        } else {
          showToast("2D Studio ONLINE — 5m 3-Script & Best-of-3 Auto-Build timers running.");
        }
      }
    } finally {
      setTogglingHub(false);
    }
  };

  const handleTriggerIdea = useCallback(async () => {
    setTriggeringIdea(true);
    try {
      const res = await fetch("/api/triggers/idea", { method: "POST" });
      if (res.ok) {
        const body = await res.json();
        const batch: ScriptRecord[] = Array.isArray(body?.scripts)
          ? body.scripts
          : body?.id
          ? [body]
          : [];
        if (batch.length > 0) {
          setScripts((prev) => {
            const ids = new Set(batch.map((b) => b.id));
            return [...batch.slice().reverse(), ...prev.filter((s) => !ids.has(s.id))];
          });
          const latest = batch[batch.length - 1];
          showToast(`Generated ${batch.length} scripts (latest: ${latest.title})`);
        }
      }
    } finally {
      setTriggeringIdea(false);
    }
  }, [showToast]);

  const handleTriggerJudge = useCallback(async () => {
    setTriggeringJudge(true);
    try {
      const res = await fetch("/api/triggers/judge", { method: "POST" });
      if (res.ok) {
        const body = await res.json();
        if (body.winner) {
          showToast(`5M Auto-Pick queued: ${body.winner.title}`);
        }
      }
    } finally {
      setTriggeringJudge(false);
    }
  }, [showToast]);

  const handleSaveScript = async (scriptId: string, payload: Partial<ScriptRecord>) => {
    const res = await fetch(`/api/scripts/${scriptId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const updated = await res.json();
      setScripts((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      showToast(`Saved changes to '${updated.title}'`);
    }
  };

  const handleDeleteScript = async (scriptId: string) => {
    const res = await fetch(`/api/scripts/${scriptId}`, { method: "DELETE" });
    if (res.ok) {
      setScripts((prev) => prev.filter((s) => s.id !== scriptId));
    }
  };

  const handleRenderScript = useCallback(
    async (scriptId: string) => {
      const res = await fetch(`/api/scripts/${scriptId}/render`, { method: "POST" });
      if (res.ok) {
        navigateProject("2d-studio");
        setActiveTab("neural");
        showToast("Dispatched to Render Queue — watch the live pipeline execute.");
      }
    },
    [navigateProject, showToast]
  );

  const handleDeleteRender = async (renderId: string) => {
    const res = await fetch(`/api/renders/${renderId}`, { method: "DELETE" });
    if (res.ok) {
      setRenders((prev) => prev.filter((r) => r.id !== renderId));
    }
  };

  const handleSaveSettings = async (updates: Partial<SettingsData>) => {
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    if (res.ok) {
      setSettings(await res.json());
    }
  };

  const handleUploadMusic = async (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/settings/music", {
      method: "POST",
      body: fd,
    });
    if (res.ok) {
      setSettings(await res.json());
    }
  };

  return (
    <div className="h-screen w-screen bg-[#04070F] text-slate-100 flex overflow-hidden">
      <ChiefHubSidebar
        route={hubRoute}
        collapsed={sidebarCollapsed}
        wsConnected={wsConnected}
        session={session}
        queue={queue}
        hubProjects={hubProjects}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        onNavigateHome={navigateHome}
        onSelectProject={navigateProject}
      />

      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        {hubRoute.view === "home" ? (
          <ChiefHubHome
            wsConnected={wsConnected}
            health={health}
            session={session}
            timers={timers}
            queue={queue}
            scripts={scripts}
            renders={renders}
            hubProjects={hubProjects}
            onOpenProject={navigateProject}
          />
        ) : hubRoute.projectId !== "2d-studio" ? (
          (() => {
            const activeProj = hubProjects.find((p) => p.id === hubRoute.projectId);
            if (!activeProj) {
              return (
                <div className="flex-1 flex items-center justify-center text-xs font-mono text-slate-400">
                  Loading workspace...
                </div>
              );
            }
            return (
              <ProjectWorkspaceView
                key={activeProj.id}
                project={activeProj}
                onRefreshProjects={refreshHubProjects}
              />
            );
          })()
        ) : (
          <>
            <TopCommandBar
              activeTab={activeTab}
              onTabChange={setActiveTab}
              wsConnected={wsConnected}
              session={session}
              timers={timers}
              scriptCount={scripts.length}
              renderCount={renders.length}
              triggeringIdea={triggeringIdea}
              triggeringJudge={triggeringJudge}
              onToggleHub={handleRequestToggleHub}
              onTriggerIdea={handleTriggerIdea}
              onTriggerJudge={handleTriggerJudge}
            />

            <main className="flex-1 min-h-0 flex flex-col overflow-hidden">
              {activeTab === "neural" && (
                <NeuralCoreView
                  agents={agents}
                  pulses={pulses}
                  session={session}
                  queue={queue}
                  timers={timers}
                  scripts={scripts}
                  renders={renders}
                  settings={settings}
                  resetPulseKey={resetPulseKey}
                  triggeringIdea={triggeringIdea}
                  triggeringJudge={triggeringJudge}
                  onRequestToggleHub={handleRequestToggleHub}
                  onTriggerIdea={handleTriggerIdea}
                  onTriggerJudge={handleTriggerJudge}
                  onRenderScript={handleRenderScript}
                  onNavigateTab={setActiveTab}
                />
              )}

              {activeTab === "vault" && (
                <ScriptVaultView
                  scripts={scripts}
                  onGenerateScript={handleTriggerIdea}
                  onSaveScript={handleSaveScript}
                  onDeleteScript={handleDeleteScript}
                  onRenderScript={handleRenderScript}
                />
              )}

              {activeTab === "renders" && (
                <CompletedRendersView renders={renders} onDeleteRender={handleDeleteRender} />
              )}

              {activeTab === "settings" && (
                <SettingsView
                  settings={settings}
                  onSaveSettings={handleSaveSettings}
                  onUploadMusic={handleUploadMusic}
                />
              )}
            </main>
          </>
        )}
      </div>

      <HubConfirmModal
        isOpen={confirmModalOpen}
        isCurrentlyActive={session.active}
        busy={togglingHub}
        onConfirm={handleConfirmToggleHub}
        onCancel={() => setConfirmModalOpen(false)}
      />

      {toast && (
        <div className="fixed bottom-4 right-5 z-50 rounded-xl bg-[#0B1120]/95 border border-[#00E5FF]/45 px-4 py-2.5 text-xs font-mono text-cyan-200 shadow-[0_0_24px_rgba(0,229,255,0.2)]">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
