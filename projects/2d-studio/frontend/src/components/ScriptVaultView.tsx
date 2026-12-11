import React, { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Crown,
  Edit3,
  Eye,
  Play,
  Plus,
  Save,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import type {
  CrowdAction,
  ProtagonistEmotion,
  ProtagonistPose,
  Scene,
  ScriptRecord,
  SfxType,
} from "../types";
import { BrowserPreviewModal } from "./BrowserPreviewModal";

interface ScriptVaultViewProps {
  scripts: ScriptRecord[];
  onGenerateScript: () => Promise<void>;
  onSaveScript: (scriptId: string, payload: Partial<ScriptRecord>) => Promise<void>;
  onDeleteScript: (scriptId: string) => Promise<void>;
  onRenderScript: (scriptId: string) => Promise<void>;
}

type FilterMode = "all" | "unbuilt" | "auto_picked" | "built";

const POSES: ProtagonistPose[] = [
  "idle_breathe",
  "nod_headphones",
  "laptop_grind",
  "walking_forward",
  "holding_cash",
  "presenting_chart",
  "calm_arms_crossed",
];
const EMOTIONS: ProtagonistEmotion[] = ["focused", "skeptical", "confident", "shocked", "smug"];
const CROWD_ACTIONS: CrowdAction[] = [
  "none",
  "point_and_laugh",
  "whisper_gossip",
  "scroll_phones",
  "stare_shocked",
  "chase_behind",
];
const SFX_OPTIONS: SfxType[] = ["none", "whoosh_clean", "ui_pop_crisp", "cash_chime", "sub_bass_hit"];

export const ScriptVaultView: React.FC<ScriptVaultViewProps> = ({
  scripts,
  onGenerateScript,
  onSaveScript,
  onDeleteScript,
  onRenderScript,
}) => {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterMode>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, ScriptRecord>>({});
  const [previewScript, setPreviewScript] = useState<ScriptRecord | null>(null);
  const [generating, setGenerating] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);

  const filtered = scripts.filter((s) => {
    if (filter === "unbuilt" && s.status === "built") return false;
    if (filter === "built" && s.status !== "built") return false;
    if (filter === "auto_picked" && !s.auto_picked) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        s.title.toLowerCase().includes(q) ||
        s.contrarian_angle.toLowerCase().includes(q) ||
        s.scenes.some((sc) => sc.narration.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const toggleExpand = (script: ScriptRecord) => {
    if (expandedId === script.id) {
      setExpandedId(null);
      return;
    }
    setDrafts((prev) => ({
      ...prev,
      [script.id]: JSON.parse(JSON.stringify(script)) as ScriptRecord,
    }));
    setExpandedId(script.id);
  };

  const updateDraftScene = (scriptId: string, sceneIdx: number, patch: Partial<Scene>) => {
    setDrafts((prev) => {
      const cur = prev[scriptId];
      if (!cur) return prev;
      const nextScenes = cur.scenes.map((sc, i) => (i === sceneIdx ? { ...sc, ...patch } : sc));
      return { ...prev, [scriptId]: { ...cur, scenes: nextScenes } };
    });
  };

  const handleSave = async (scriptId: string) => {
    const draft = drafts[scriptId];
    if (!draft) return;
    setSavingId(scriptId);
    try {
      await onSaveScript(scriptId, {
        title: draft.title,
        contrarian_angle: draft.contrarian_angle,
        scenes: draft.scenes,
      });
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-5">
      <div className="max-w-6xl mx-auto space-y-4">
        {/* Header Bar */}
        <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#3B82F6] shadow-[0_0_10px_#3B82F6]" />
              <h1 className="font-display text-lg font-bold tracking-wide text-slate-100">
                SCRIPT VAULT
              </h1>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                ({filtered.length} scripts)
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Edit contrarian scenes inline, preview deterministic motion graphics, or hit Play to queue 1080×1920 rendering.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search hooks or titles..."
                className="pl-8 pr-3 py-1.5 rounded-xl bg-[#050914] text-xs text-slate-100 placeholder:text-slate-500 hairline-border focus:outline-none focus:border-[#3B82F6]"
              />
            </div>

            <div className="flex items-center bg-[#050914] rounded-xl p-1 hairline-border">
              {(
                [
                  ["all", "All"],
                  ["unbuilt", "Unbuilt"],
                  ["auto_picked", "Auto-Picked"],
                  ["built", "Built"],
                ] as [FilterMode, string][]
              ).map(([id, lbl]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFilter(id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all ${
                    filter === id
                      ? "bg-[#3B82F6]/20 text-blue-300 border border-[#3B82F6]/40"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={generating}
              onClick={async () => {
                setGenerating(true);
                try {
                  await onGenerateScript();
                } finally {
                  setGenerating(false);
                }
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#00E5FF]/15 text-[#00E5FF] border border-[#00E5FF]/40 text-xs font-display font-bold tracking-wider uppercase hover:bg-[#00E5FF]/25 disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              {generating ? "Generating 3x..." : "Generate 3 Scripts"}
            </button>
          </div>
        </div>

        {/* Script Card List */}
        {filtered.length === 0 ? (
          <div className="glass-panel rounded-2xl p-10 text-center text-slate-400 text-sm">
            No scripts match your current filter.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((script) => {
              const isExpanded = expandedId === script.id;
              const draft = drafts[script.id] || script;
              const isRendering = script.status === "rendering" || script.status === "queued";
              const hookExcerpt = script.scenes[0]?.narration || script.contrarian_angle;

              return (
                <div
                  key={script.id}
                  className="glass-panel rounded-2xl overflow-hidden transition-all hover:border-blue-400/35"
                >
                  <div className="flex items-stretch">
                    {/* Main Info Body */}
                    <div className="flex-1 p-4 min-w-0 flex flex-col justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-base font-bold text-slate-100 truncate">
                          {script.title}
                        </h3>

                        <span
                          className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase ${
                            script.source === "GEMINI"
                              ? "bg-cyan-500/15 text-[#00E5FF]"
                              : "bg-slate-800 text-slate-300"
                          }`}
                        >
                          {script.source}
                        </span>

                        <span
                          className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase ${
                            script.status === "built"
                              ? "bg-emerald-500/15 text-emerald-300"
                              : script.status === "rendering"
                              ? "bg-rose-500/20 text-rose-300 animate-pulse"
                              : script.status === "queued"
                              ? "bg-amber-500/15 text-amber-300"
                              : "bg-blue-500/15 text-blue-300"
                          }`}
                        >
                          {script.status}
                        </span>

                        {script.auto_picked && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#A855F7]/20 text-purple-300 border border-[#A855F7]/40">
                            <Crown className="w-3 h-3" />
                            AUTO-PICK
                          </span>
                        )}

                        <span className="ml-auto text-[11px] font-mono text-slate-400 tabular-nums">
                          Hook {script.hook_score}/100 · {script.scenes.length} scenes · ~{script.est_duration_sec}s ·{" "}
                          {new Date(script.created_at).toLocaleString()}
                        </span>
                      </div>

                      <p className="text-sm text-slate-300 line-clamp-2">
                        <span className="text-[#00E5FF] font-mono text-xs mr-1.5">HOOK:</span>
                        "{hookExcerpt}"
                      </p>

                      {script.judge_rationale && (
                        <p className="text-xs font-mono text-purple-300/90 bg-purple-500/10 rounded-lg px-2.5 py-1.5 border border-purple-400/20">
                          <Sparkles className="w-3 h-3 inline mr-1.5" />
                          Judge Rationale: {script.judge_rationale}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => toggleExpand(script)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 text-xs font-medium text-slate-200 border border-slate-600/30"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-[#3B82F6]" />
                          {isExpanded ? "Close Editor" : "Inline Scene Editor"}
                          {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        </button>

                        <button
                          type="button"
                          onClick={() => setPreviewScript(script)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 text-xs font-medium text-slate-200 border border-slate-600/30"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#00E5FF]" />
                          Browser Preview
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteScript(script.id)}
                          className="ml-auto flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                          title="Delete script"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Oversized Full-Height Right-Side Play Button (min 72px) */}
                    <button
                      type="button"
                      disabled={isRendering}
                      onClick={() => onRenderScript(script.id)}
                      aria-label={`Render ${script.title}`}
                      className="min-w-[88px] min-h-[72px] w-24 shrink-0 flex flex-col items-center justify-center gap-1 border-l border-slate-400/15 bg-gradient-to-b from-[#3B82F6]/20 via-[#00E5FF]/15 to-[#10B981]/20 hover:from-[#3B82F6]/35 hover:to-[#00E5FF]/35 hover:-translate-y-0.5 active:translate-y-0 transition-all group disabled:opacity-50"
                      style={{
                        boxShadow: isRendering ? "none" : "inset 0 0 26px rgba(0, 229, 255, 0.14)",
                      }}
                    >
                      <div className="w-11 h-11 rounded-full bg-[#00E5FF] text-[#04070F] flex items-center justify-center shadow-[0_0_22px_rgba(0,229,255,0.65)] group-hover:scale-110 transition-transform">
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      </div>
                      <span className="text-[10px] font-mono font-bold tracking-widest uppercase text-[#00E5FF]">
                        {isRendering ? "ACTIVE" : "RENDER"}
                      </span>
                    </button>
                  </div>

                  {/* Expandable Inline Scene Editor */}
                  {isExpanded && (
                    <div className="border-t border-slate-400/15 bg-[#050914]/90 p-4 space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">
                            Script Title
                          </label>
                          <input
                            type="text"
                            value={draft.title}
                            onChange={(e) =>
                              setDrafts((p) => ({
                                ...p,
                                [script.id]: { ...draft, title: e.target.value },
                              }))
                            }
                            className="w-full rounded-lg bg-[#0B1120] px-3 py-1.5 text-xs text-slate-100 hairline-border focus:outline-none focus:border-[#3B82F6]"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">
                            Contrarian Angle
                          </label>
                          <input
                            type="text"
                            value={draft.contrarian_angle}
                            onChange={(e) =>
                              setDrafts((p) => ({
                                ...p,
                                [script.id]: { ...draft, contrarian_angle: e.target.value },
                              }))
                            }
                            className="w-full rounded-lg bg-[#0B1120] px-3 py-1.5 text-xs text-slate-100 hairline-border focus:outline-none focus:border-[#3B82F6]"
                          />
                        </div>
                      </div>

                      <div className="space-y-2.5">
                        {draft.scenes.map((sc, idx) => (
                          <div
                            key={idx}
                            className="rounded-xl bg-[#0B1120]/80 p-3 hairline-border space-y-2"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-mono font-bold text-[#3B82F6]">
                                SCENE {idx + 1}
                              </span>
                              {sc.ui_card && (
                                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300">
                                  HUD CARD: {sc.ui_card.template.toUpperCase()}
                                </span>
                              )}
                            </div>

                            <textarea
                              rows={2}
                              value={sc.narration}
                              onChange={(e) =>
                                updateDraftScene(script.id, idx, { narration: e.target.value })
                              }
                              className="w-full rounded-lg bg-[#050914] px-3 py-1.5 text-xs text-slate-100 hairline-border focus:outline-none focus:border-[#00E5FF]"
                            />

                            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                              <div>
                                <label className="text-[10px] font-mono text-slate-400 block mb-0.5">
                                  Pose
                                </label>
                                <select
                                  value={sc.protagonist_pose}
                                  onChange={(e) =>
                                    updateDraftScene(script.id, idx, {
                                      protagonist_pose: e.target.value as ProtagonistPose,
                                    })
                                  }
                                  className="w-full rounded-lg bg-[#050914] px-2 py-1 text-[11px] text-slate-200 hairline-border"
                                >
                                  {POSES.map((p) => (
                                    <option key={p} value={p}>
                                      {p}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <label className="text-[10px] font-mono text-slate-400 block mb-0.5">
                                  Emotion
                                </label>
                                <select
                                  value={sc.protagonist_emotion}
                                  onChange={(e) =>
                                    updateDraftScene(script.id, idx, {
                                      protagonist_emotion: e.target.value as ProtagonistEmotion,
                                    })
                                  }
                                  className="w-full rounded-lg bg-[#050914] px-2 py-1 text-[11px] text-slate-200 hairline-border"
                                >
                                  {EMOTIONS.map((em) => (
                                    <option key={em} value={em}>
                                      {em}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <label className="text-[10px] font-mono text-slate-400 block mb-0.5">
                                  Crowd Action
                                </label>
                                <select
                                  value={sc.crowd_action}
                                  onChange={(e) =>
                                    updateDraftScene(script.id, idx, {
                                      crowd_action: e.target.value as CrowdAction,
                                    })
                                  }
                                  className="w-full rounded-lg bg-[#050914] px-2 py-1 text-[11px] text-slate-200 hairline-border"
                                >
                                  {CROWD_ACTIONS.map((ca) => (
                                    <option key={ca} value={ca}>
                                      {ca}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <label className="text-[10px] font-mono text-slate-400 block mb-0.5">
                                  SFX
                                </label>
                                <select
                                  value={sc.sfx}
                                  onChange={(e) =>
                                    updateDraftScene(script.id, idx, {
                                      sfx: e.target.value as SfxType,
                                    })
                                  }
                                  className="w-full rounded-lg bg-[#050914] px-2 py-1 text-[11px] text-slate-200 hairline-border"
                                >
                                  {SFX_OPTIONS.map((sx) => (
                                    <option key={sx} value={sx}>
                                      {sx}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          disabled={savingId === script.id}
                          onClick={() => handleSave(script.id)}
                          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#3B82F6] text-white text-xs font-display font-bold tracking-wider uppercase hover:brightness-110 disabled:opacity-50"
                        >
                          <Save className="w-3.5 h-3.5" />
                          {savingId === script.id ? "Saving..." : "Save Scene Changes"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {previewScript && (
        <BrowserPreviewModal script={previewScript} onClose={() => setPreviewScript(null)} />
      )}
    </div>
  );
};
