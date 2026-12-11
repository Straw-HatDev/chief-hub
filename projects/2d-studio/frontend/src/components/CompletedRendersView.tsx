import React, { useRef, useState } from "react";
import { Crown, Download, Film, Pause, Play, Trash2, X } from "lucide-react";
import type { RenderRecord } from "../types";

interface CompletedRendersViewProps {
  renders: RenderRecord[];
  onDeleteRender: (renderId: string) => Promise<void>;
}

export const CompletedRendersView: React.FC<CompletedRendersViewProps> = ({
  renders,
  onDeleteRender,
}) => {
  const [activeRender, setActiveRender] = useState<RenderRecord | null>(null);
  const [playing, setPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const openModal = (rec: RenderRecord) => {
    setActiveRender(rec);
    setCurrentTime(0);
    setDuration(rec.duration_sec);
    setPlaying(true);
  };

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play();
      setPlaying(true);
    } else {
      v.pause();
      setPlaying(false);
    }
  };

  const currentMs = currentTime * 1000;
  const activeScene = activeRender?.timeline?.scenes?.find(
    (s) => currentMs >= s.start_ms && currentMs < s.end_ms
  );

  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-5">
      <div className="max-w-6xl mx-auto space-y-4">
        <div className="glass-panel rounded-2xl p-4 flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] shadow-[0_0_10px_#10B981]" />
              <h1 className="font-display text-lg font-bold tracking-wide text-slate-100">
                COMPLETED RENDERS
              </h1>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                ({renders.length} archived)
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              1080×1920 30fps H.264 vertical masters with -14 LUFS audio normalization and extracted 9:16 cover thumbnails.
            </p>
          </div>
        </div>

        {renders.length === 0 ? (
          <div className="glass-panel rounded-2xl p-12 text-center space-y-2">
            <Film className="w-8 h-8 text-[#10B981]/60 mx-auto" />
            <p className="text-sm text-slate-300 font-medium">No rendered MP4s archived yet.</p>
            <p className="text-xs text-slate-500">
              Open Script Vault and press the right-side Play button on any script to render your first 9:16 master.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {renders.map((rec) => {
              const isAuto = rec.origin === "5M AUTO-PICK" || rec.origin === "1HR AUTO-PICK";
              return (
                <div
                  key={rec.id}
                  className="glass-panel rounded-2xl overflow-hidden flex flex-col group hover:border-emerald-400/40 transition-all"
                >
                  {/* 9:16 Thumbnail Cover */}
                  <button
                    type="button"
                    onClick={() => openModal(rec)}
                    className="relative aspect-[9/16] w-full bg-[#040812] overflow-hidden"
                  >
                    <img
                      src={rec.thumb_url}
                      alt={rec.title}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#04070F] via-transparent to-black/35" />

                    {/* Origin Badge */}
                    <span
                      className={`absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase backdrop-blur-md ${
                        isAuto
                          ? "bg-[#A855F7]/25 text-purple-200 border border-[#A855F7]/50"
                          : "bg-[#00E5FF]/20 text-cyan-200 border border-[#00E5FF]/45"
                      }`}
                    >
                      {isAuto && <Crown className="w-3 h-3" />}
                      {rec.origin}
                    </span>

                    <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/70 text-[10px] font-mono text-slate-200 tabular-nums">
                      {rec.duration_sec.toFixed(1)}s
                    </span>

                    <div className="absolute inset-0 flex items-center justify-center opacity-85 group-hover:opacity-100 transition-opacity">
                      <div className="w-12 h-12 rounded-full bg-[#10B981]/90 text-[#04070F] flex items-center justify-center shadow-[0_0_24px_rgba(16,185,129,0.65)] group-hover:scale-110 transition-transform">
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      </div>
                    </div>
                  </button>

                  {/* Card Footer */}
                  <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <h3 className="font-display text-sm font-bold text-slate-100 line-clamp-1">
                        {rec.title}
                      </h3>
                      <p className="text-[11px] font-mono text-slate-400 mt-0.5 tabular-nums">
                        {new Date(rec.created_at).toLocaleString()} ·{" "}
                        {(rec.file_size_bytes / (1024 * 1024)).toFixed(2)} MB
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <a
                        href={`/api/renders/${rec.id}/download`}
                        className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#10B981]/15 text-emerald-300 border border-[#10B981]/40 text-xs font-semibold hover:bg-[#10B981]/25 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download MP4
                      </a>
                      <button
                        type="button"
                        onClick={() => onDeleteRender(rec.id)}
                        className="p-1.5 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-400/25 transition-colors"
                        title="Delete render"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Vertical Theater Player Modal */}
      {activeRender && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-panel rounded-2xl max-w-4xl w-full p-5 flex flex-col md:flex-row gap-5 border border-emerald-400/35 shadow-2xl">
            <div className="mx-auto md:mx-0 shrink-0 rounded-xl overflow-hidden bg-black border border-slate-600/40 shadow-[0_0_40px_rgba(16,185,129,0.16)]">
              <video
                ref={videoRef}
                src={activeRender.video_url}
                autoPlay
                playsInline
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
                onEnded={() => setPlaying(false)}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                className="w-[280px] h-[498px] md:w-[315px] md:h-[560px] object-contain bg-black"
              />
            </div>

            <div className="flex-1 flex flex-col justify-between min-w-0">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#10B981]">
                      THEATER PLAYER · {activeRender.origin}
                    </span>
                    <h3 className="font-display text-xl font-bold text-slate-100 mt-0.5">
                      {activeRender.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveRender(null)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Scrubber */}
                <div className="mt-4 rounded-xl bg-[#050914] p-3.5 hairline-border">
                  <div className="flex items-center justify-between text-xs font-mono text-slate-300 mb-2 tabular-nums">
                    <span>
                      {currentTime.toFixed(1)}s / {(duration || activeRender.duration_sec).toFixed(1)}s
                    </span>
                    <span>1080×1920 · 30fps</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0.1, duration || activeRender.duration_sec)}
                    step={0.05}
                    value={currentTime}
                    onChange={(e) => {
                      const t = Number(e.target.value);
                      if (videoRef.current) videoRef.current.currentTime = t;
                      setCurrentTime(t);
                    }}
                    className="w-full accent-[#10B981] cursor-pointer"
                  />
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={togglePlay}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#10B981]/20 text-emerald-300 border border-[#10B981]/45 text-xs font-semibold hover:bg-[#10B981]/30"
                    >
                      {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      {playing ? "Pause" : "Play"}
                    </button>
                    <a
                      href={`/api/renders/${activeRender.id}/download`}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-800 text-slate-200 border border-slate-600/30 text-xs font-semibold hover:bg-slate-700"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download MP4
                    </a>
                  </div>
                </div>

                {/* Scene Caption Inspection */}
                <div className="mt-4">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block mb-2">
                    SCENE CAPTION INSPECTION
                  </span>
                  <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                    {(activeRender.timeline?.scenes || []).map((sc, idx) => {
                      const isCur = activeScene?.scene_index === idx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            if (videoRef.current) {
                              videoRef.current.currentTime = sc.start_ms / 1000;
                            }
                          }}
                          className={`w-full text-left rounded-xl p-2.5 border transition-all ${
                            isCur
                              ? "bg-emerald-500/10 border-emerald-400/50"
                              : "bg-[#050914]/70 border-slate-400/15 hover:border-slate-400/35"
                          }`}
                        >
                          <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mb-1 tabular-nums">
                            <span className={isCur ? "text-emerald-300 font-bold" : ""}>
                              SCENE {idx + 1} · {sc.protagonist_pose}
                            </span>
                            <span>
                              {(sc.start_ms / 1000).toFixed(1)}s – {(sc.end_ms / 1000).toFixed(1)}s
                            </span>
                          </div>
                          <p className="text-xs text-slate-200">{sc.narration}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
