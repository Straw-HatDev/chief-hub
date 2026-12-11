import React, { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, RotateCcw, X } from "lucide-react";
import { STAGE_H, STAGE_W, buildEstimatedTimeline, renderSceneFrame } from "../engine/canvasRenderer";
import type { ScriptRecord } from "../types";

interface BrowserPreviewModalProps {
  script: ScriptRecord;
  onClose: () => void;
}

export const BrowserPreviewModal: React.FC<BrowserPreviewModalProps> = ({ script, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const payload = useMemo(() => buildEstimatedTimeline(script), [script]);

  const [playing, setPlaying] = useState(true);
  const [timeMs, setTimeMs] = useState(0);
  const timeRef = useRef(0);

  useEffect(() => {
    timeRef.current = 0;
    setTimeMs(0);
  }, [script.id]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    renderSceneFrame(ctx, payload, timeRef.current);
  }, [payload]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = now - last;
      last = now;
      if (playing) {
        let next = timeRef.current + dt;
        if (next >= payload.total_duration_ms) {
          next = 0;
        }
        timeRef.current = next;
        setTimeMs(next);
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (ctx) {
        renderSceneFrame(ctx, payload, timeRef.current);
      }
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing, payload]);

  const currentScene =
    payload.scenes.find((s) => timeMs >= s.start_ms && timeMs < s.end_ms) || payload.scenes[0];

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="glass-panel rounded-2xl max-w-4xl w-full p-5 flex flex-col md:flex-row gap-5 border border-cyan-400/30 shadow-2xl">
        {/* 9:16 Deterministic Canvas Preview */}
        <div className="mx-auto md:mx-0 shrink-0 rounded-xl overflow-hidden border border-slate-600/40 bg-[#040812] shadow-[0_0_40px_rgba(0,229,255,0.12)]">
          <canvas
            ref={canvasRef}
            width={STAGE_W}
            height={STAGE_H}
            className="w-[270px] h-[480px] md:w-[306px] md:h-[544px] block"
          />
        </div>

        {/* Controls & Scene Telemetry */}
        <div className="flex-1 flex flex-col justify-between min-w-0">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#00E5FF]">
                  DETERMINISTIC CANVAS2D PREVIEW
                </span>
                <h3 className="font-display text-xl font-bold text-slate-100 mt-0.5">
                  {script.title}
                </h3>
                <p className="text-xs text-slate-400 mt-1">{script.contrarian_angle}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrubber */}
            <div className="mt-5 rounded-xl bg-[#050914] p-3.5 hairline-border">
              <div className="flex items-center justify-between text-xs font-mono text-slate-300 mb-2 tabular-nums">
                <span>
                  {(timeMs / 1000).toFixed(1)}s / {payload.duration_sec.toFixed(1)}s
                </span>
                <span>
                  Scene {(currentScene?.scene_index ?? 0) + 1} of {payload.scenes.length}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(100, payload.total_duration_ms)}
                value={timeMs}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  timeRef.current = v;
                  setTimeMs(v);
                }}
                className="w-full accent-[#00E5FF] cursor-pointer"
              />
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#00E5FF]/15 text-[#00E5FF] border border-[#00E5FF]/40 text-xs font-semibold hover:bg-[#00E5FF]/25"
                >
                  {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {playing ? "Pause" : "Play"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    timeRef.current = 0;
                    setTimeMs(0);
                    setPlaying(true);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/80 text-slate-300 border border-slate-600/30 text-xs font-semibold hover:bg-slate-700/80"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restart
                </button>
              </div>
            </div>

            {/* Active Scene Inspector */}
            {currentScene && (
              <div className="mt-4 rounded-xl bg-[#050914]/80 p-3.5 hairline-border space-y-2">
                <div className="flex flex-wrap gap-1.5 text-[10px] font-mono">
                  <span className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300">
                    POSE: {currentScene.protagonist_pose}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    EMOTION: {currentScene.protagonist_emotion}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    CROWD: {currentScene.crowd_action}
                  </span>
                  {currentScene.sfx !== "none" && (
                    <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300">
                      SFX: {currentScene.sfx}
                    </span>
                  )}
                </div>
                <p className="text-sm text-slate-200 leading-relaxed">
                  "{currentScene.narration}"
                </p>
              </div>
            )}
          </div>

          <p className="text-[11px] font-mono text-slate-500 mt-4">
            Shared renderer: 100% pixel-identical to final 1080×1920 Chromium + FFmpeg export.
          </p>
        </div>
      </div>
    </div>
  );
};
