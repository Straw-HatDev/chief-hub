import React, { useCallback, useEffect, useState } from "react";
import {
  Check,
  Code2,
  Copy,
  ExternalLink,
  FolderOpen,
  Image as ImageIcon,
  Play,
  RefreshCw,
  Square,
  Terminal,
  X,
} from "lucide-react";
import { getProjectIcon } from "./ChiefHubSidebar";
import type { HubProjectStatus } from "./projects";

interface ProjectFileEntry {
  path: string;
  size_bytes: number;
  ext: string;
  previewable: boolean;
}

interface ProjectWorkspaceViewProps {
  project: HubProjectStatus;
  onRefreshProjects: () => Promise<void>;
}

export const ProjectWorkspaceView: React.FC<ProjectWorkspaceViewProps> = ({
  project,
  onRefreshProjects,
}) => {
  const [files, setFiles] = useState<ProjectFileEntry[]>([]);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [fileContent, setFileContent] = useState<string>("");
  const [loadingFile, setLoadingFile] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [drawerTab, setDrawerTab] = useState<"none" | "files" | "logs">("none");
  const [serverBusy, setServerBusy] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);
  const [viewMode, setViewMode] = useState<"embed" | "live">(
    project.running && project.live_url && !project.embed_url ? "live" : "embed"
  );
  const [lightboxImg, setLightboxImg] = useState<{ name: string; url: string; size_kb: number } | null>(
    null
  );
  const [copiedPath, setCopiedPath] = useState(false);

  const loadFiles = useCallback(async () => {
    try {
      const res = await fetch(`/api/hub/projects/${project.id}/files`);
      if (res.ok) {
        const list: ProjectFileEntry[] = await res.json();
        setFiles(list);
        const firstReadable = list.find((f) => f.previewable);
        if (firstReadable) {
          setSelectedFile((prev) => prev || firstReadable.path);
        }
      }
    } catch {
      // ignore
    }
  }, [project.id]);

  const loadLogs = useCallback(async () => {
    if (!project.runnable) return;
    try {
      const res = await fetch(`/api/hub/projects/${project.id}/logs`);
      if (res.ok) {
        const body = await res.json();
        setLogs(body.logs || []);
      }
    } catch {
      // ignore
    }
  }, [project.id, project.runnable]);

  useEffect(() => {
    setFiles([]);
    setSelectedFile(null);
    setFileContent("");
    setLogs([]);
    setLightboxImg(null);
    setDrawerTab(project.kind === "runnable_app" || project.kind === "extension" ? "files" : "none");
    setViewMode(
      project.running && project.live_url && (!project.embed_url || project.id === "status-app")
        ? "live"
        : "embed"
    );
    loadFiles();
    loadLogs();
  }, [project.id, project.kind, project.embed_url, project.live_url, loadFiles, loadLogs]);

  useEffect(() => {
    if (!selectedFile || !files.some((f) => f.path === selectedFile)) return;
    let cancelled = false;
    setLoadingFile(true);
    fetch(`/api/hub/projects/${project.id}/file?path=${encodeURIComponent(selectedFile)}`)
      .then(async (r) => {
        if (!r.ok) throw new Error("Unable to read file");
        return r.json();
      })
      .then((data) => {
        if (!cancelled) setFileContent(data.content || "");
      })
      .catch(() => {
        if (!cancelled) setFileContent("// Preview unavailable for this file type.");
      })
      .finally(() => {
        if (!cancelled) setLoadingFile(false);
      });
    return () => {
      cancelled = true;
    };
  }, [project.id, selectedFile, files]);

  useEffect(() => {
    if (!project.runnable) return;
    const id = window.setInterval(() => {
      if (drawerTab === "logs" || project.running) {
        loadLogs();
      }
    }, 2500);
    return () => window.clearInterval(id);
  }, [project.runnable, project.running, drawerTab, loadLogs]);

  const handleStart = async () => {
    setServerBusy(true);
    try {
      await fetch(`/api/hub/projects/${project.id}/start`, { method: "POST" });
      setDrawerTab("logs");
      await loadLogs();
      window.setTimeout(() => {
        onRefreshProjects();
        loadLogs();
      }, 1500);
      await onRefreshProjects();
    } finally {
      setServerBusy(false);
    }
  };

  const handleStop = async () => {
    setServerBusy(true);
    try {
      await fetch(`/api/hub/projects/${project.id}/stop`, { method: "POST" });
      await loadLogs();
      await onRefreshProjects();
    } finally {
      setServerBusy(false);
    }
  };

  const handleOpenFolder = async () => {
    await fetch(`/api/hub/projects/${project.id}/open-folder`, { method: "POST" });
  };

  const handleCopyPath = async () => {
    try {
      await navigator.clipboard.writeText(project.path);
      setCopiedPath(true);
      window.setTimeout(() => setCopiedPath(false), 1800);
    } catch {
      // ignore
    }
  };

  const rendersList = project.extra?.renders || [];
  const manifest = project.extra?.manifest;
  // STATUS NI requires its own PowerShell API server on :8765; only embed once live so it doesn't 404 against 2D Studio
  const requiresLiveServerForEmbed = project.id === "status-app";
  const activeUrl =
    viewMode === "live" && project.live_url && project.running
      ? project.live_url
      : requiresLiveServerForEmbed
      ? project.running
        ? project.live_url
        : null
      : project.embed_url || (project.running ? project.live_url : null);

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#04070F] overflow-hidden">
      {/* Workspace Top Bar */}
      <header className="h-[64px] shrink-0 bg-[#060B16]/95 border-b border-slate-400/15 px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border"
            style={{
              backgroundColor: `${project.accent_color}18`,
              borderColor: `${project.accent_color}45`,
            }}
          >
            {getProjectIcon(project.id, "w-4.5 h-4.5", { color: project.accent_color })}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-display text-sm font-bold text-slate-100 truncate">
                {project.name}
              </h1>
              <span
                className="text-[9.5px] font-mono font-bold px-2 py-0.5 rounded"
                style={{
                  backgroundColor: `${project.accent_color}18`,
                  color: project.accent_color,
                }}
              >
                {project.badge}
              </span>
              {project.runnable && (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-mono font-bold border ${
                    project.running
                      ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/40"
                      : "bg-slate-800 text-slate-400 border-slate-600/35"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      project.running ? "bg-emerald-400 animate-pulse" : "bg-slate-500"
                    }`}
                  />
                  {project.running ? `LIVE :${project.port}` : "OFFLINE"}
                </span>
              )}
            </div>
            <p className="text-[11px] font-mono text-slate-400 truncate">{project.path}</p>
          </div>
        </div>

        {/* Workspace Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {project.runnable && (
            <>
              {!project.running ? (
                <button
                  type="button"
                  disabled={serverBusy}
                  onClick={handleStart}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-400/45 text-xs font-display font-bold uppercase tracking-wider hover:bg-emerald-500/30 disabled:opacity-50"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{serverBusy ? "Starting..." : "Start Server"}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={serverBusy}
                  onClick={handleStop}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/20 text-rose-300 border border-rose-400/45 text-xs font-display font-bold uppercase tracking-wider hover:bg-rose-500/30 disabled:opacity-50"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Stop Server</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setDrawerTab((d) => (d === "logs" ? "none" : "logs"))}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono border transition-colors ${
                  drawerTab === "logs"
                    ? "bg-slate-800 text-cyan-300 border-cyan-400/45"
                    : "bg-[#0B1120] text-slate-300 border-slate-500/25 hover:bg-slate-800"
                }`}
              >
                <Terminal className="w-3.5 h-3.5" />
                <span>Logs</span>
              </button>
            </>
          )}

          {project.embed_url && project.live_url && project.running && (
            <button
              type="button"
              onClick={() => {
                setViewMode((v) => (v === "embed" ? "live" : "embed"));
                setIframeKey((k) => k + 1);
              }}
              className="px-2.5 py-1.5 rounded-xl bg-[#0B1120] text-xs font-mono text-slate-300 border border-slate-500/25 hover:bg-slate-800"
            >
              {viewMode === "live" ? "Static View" : `Live :${project.port}`}
            </button>
          )}

          {activeUrl && (
            <>
              <button
                type="button"
                onClick={() => setIframeKey((k) => k + 1)}
                title="Reload preview"
                className="p-2 rounded-xl bg-[#0B1120] text-slate-300 border border-slate-500/25 hover:text-cyan-300 hover:bg-slate-800"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
              <a
                href={activeUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0B1120] text-slate-200 border border-slate-500/25 text-xs font-mono hover:border-cyan-400/45"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>New Tab</span>
              </a>
            </>
          )}

          <button
            type="button"
            onClick={() => setDrawerTab((d) => (d === "files" ? "none" : "files"))}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono border transition-colors ${
              drawerTab === "files"
                ? "bg-slate-800 text-cyan-300 border-cyan-400/45"
                : "bg-[#0B1120] text-slate-300 border-slate-500/25 hover:bg-slate-800"
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Files ({files.length})</span>
          </button>

          <button
            type="button"
            onClick={handleOpenFolder}
            title="Open project folder in Explorer"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0B1120] text-slate-300 border border-slate-500/25 text-xs font-mono hover:bg-slate-800"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Folder</span>
          </button>
        </div>
      </header>

      {/* Main Content + Optional Code/Log Side Drawer */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Primary Project Surface */}
        <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
          {project.kind === "gallery" ? (
            <div className="flex-1 overflow-y-auto p-6">
              <div className="max-w-6xl mx-auto space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-amber-400" />
                    <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-200">
                      Blender 3D Renders ({rendersList.length})
                    </h2>
                  </div>
                  <span className="text-xs font-mono text-slate-400">
                    {project.file_count} project files · {project.size_mb} MB
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {rendersList.map((img) => (
                    <button
                      key={img.name}
                      type="button"
                      onClick={() => setLightboxImg(img)}
                      className="glass-panel rounded-2xl overflow-hidden text-left border border-slate-400/20 hover:border-amber-400/55 transition-all group"
                    >
                      <div className="aspect-video bg-[#040812] overflow-hidden">
                        <img
                          src={img.url}
                          alt={img.name}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      </div>
                      <div className="p-3 flex items-center justify-between text-xs font-mono">
                        <span className="text-slate-200 truncate">{img.name}</span>
                        <span className="text-slate-400 shrink-0">{img.size_kb} KB</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : project.kind === "extension" ? (
            <div className="flex-1 overflow-y-auto p-6">
              <div className="max-w-4xl mx-auto space-y-4">
                <div className="glass-panel rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-purple-300">
                        CHROME MANIFEST V{manifest?.manifest_version ?? 3}
                      </span>
                      <h2 className="font-display text-lg font-bold text-slate-100 mt-0.5">
                        {manifest?.name || project.name}
                      </h2>
                      <p className="text-xs font-mono text-slate-400 mt-0.5">
                        Version {manifest?.version || "10.0"} · Unpacked extension directory
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleCopyPath}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-500/20 text-purple-200 border border-purple-400/45 text-xs font-mono font-semibold hover:bg-purple-500/30"
                    >
                      {copiedPath ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedPath ? "Path Copied" : "Copy Unpacked Path"}
                    </button>
                  </div>

                  {manifest?.host_permissions && (
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                        Host Permissions
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {manifest.host_permissions.map((hp) => (
                          <span
                            key={hp}
                            className="px-2.5 py-1 rounded-lg bg-[#050914] text-xs font-mono text-purple-200 hairline-border"
                          >
                            {hp}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {manifest?.content_scripts && (
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                        Content Scripts
                      </span>
                      <div className="space-y-1.5">
                        {manifest.content_scripts.map((cs, i) => (
                          <div
                            key={i}
                            className="rounded-xl bg-[#050914] p-3 hairline-border text-xs font-mono text-slate-300 space-y-1"
                          >
                            <div>Scripts: {(cs.js || []).join(", ")}</div>
                            <div className="text-slate-400">Matches: {(cs.matches || []).join(", ")}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : activeUrl ? (
            <iframe
              key={`${project.id}-${iframeKey}-${activeUrl}`}
              src={activeUrl}
              title={project.name}
              className="w-full h-full border-0 bg-[#04070F]"
            />
          ) : (
            <div className="flex-1 flex items-center justify-center p-8">
              <div className="glass-panel rounded-2xl p-8 max-w-md text-center space-y-4">
                <div
                  className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center border"
                  style={{
                    backgroundColor: `${project.accent_color}18`,
                    borderColor: `${project.accent_color}45`,
                  }}
                >
                  {getProjectIcon(project.id, "w-6 h-6", { color: project.accent_color })}
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-100">{project.name}</h2>
                  <p className="text-xs text-slate-400 mt-1">{project.subtitle}</p>
                </div>
                <p className="text-xs font-mono text-slate-400">
                  Server is currently offline on port {project.port}. Start the dev server to view live.
                </p>
                <button
                  type="button"
                  disabled={serverBusy}
                  onClick={handleStart}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 text-[#04070F] text-xs font-display font-bold uppercase tracking-wider hover:brightness-110 disabled:opacity-50"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>{serverBusy ? "Starting..." : `Start Server (:${project.port})`}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Optional Side Drawer: Files/Code Viewer or Live Server Logs */}
        {drawerTab !== "none" && (
          <aside className="w-[420px] max-w-[46vw] shrink-0 h-full bg-[#050914] border-l border-slate-400/15 flex flex-col overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-slate-400/15 flex items-center justify-between">
              <span className="font-display text-xs font-bold uppercase tracking-wider text-slate-200">
                {drawerTab === "logs" ? "Server Output" : `Workspace Files (${files.length})`}
              </span>
              <button
                type="button"
                onClick={() => setDrawerTab("none")}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {drawerTab === "logs" ? (
              <div className="flex-1 overflow-y-auto p-3 font-mono text-[11px] text-slate-300 space-y-1">
                {logs.length === 0 ? (
                  <div className="text-slate-500">No server output yet.</div>
                ) : (
                  logs.map((line, i) => (
                    <div key={i} className="break-all leading-relaxed">
                      {line}
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                <div className="max-h-44 overflow-y-auto border-b border-slate-400/15 p-2 space-y-0.5">
                  {files.map((f) => (
                    <button
                      key={f.path}
                      type="button"
                      onClick={() => setSelectedFile(f.path)}
                      className={`w-full flex items-center justify-between gap-2 px-2 py-1 rounded-lg text-left text-[11px] font-mono transition-colors ${
                        selectedFile === f.path
                          ? "bg-slate-800 text-cyan-300"
                          : "text-slate-300 hover:bg-slate-800/50"
                      }`}
                    >
                      <span className="truncate">{f.path}</span>
                      <span className="text-[10px] text-slate-500 shrink-0 tabular-nums">
                        {Math.max(1, Math.round(f.size_bytes / 1024))} KB
                      </span>
                    </button>
                  ))}
                </div>
                <div className="flex-1 overflow-auto p-3 bg-[#04070F] font-mono text-[11px] text-slate-300 whitespace-pre leading-relaxed">
                  {loadingFile ? "Loading..." : fileContent || "Select a text file to preview."}
                </div>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Render Lightbox Modal */}
      {lightboxImg && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-6"
          onClick={() => setLightboxImg(null)}
        >
          <div
            className="glass-panel rounded-2xl max-w-5xl w-full p-4 space-y-3 border border-amber-400/40"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-amber-300">{lightboxImg.name}</span>
              <button
                type="button"
                onClick={() => setLightboxImg(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={lightboxImg.url}
              alt={lightboxImg.name}
              className="w-full max-h-[78vh] object-contain rounded-xl bg-black"
            />
          </div>
        </div>
      )}
    </div>
  );
};
