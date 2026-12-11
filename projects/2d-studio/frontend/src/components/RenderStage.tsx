import { useEffect, useRef } from "react";
import { STAGE_H, STAGE_W, renderSceneFrame } from "../engine/canvasRenderer";
import type { RenderPayload } from "../types";

declare global {
  interface Window {
    __renderStageReady?: boolean;
    __loadRenderPayload?: (payload: RenderPayload) => void;
    __renderFrameAt?: (timeMs: number) => void;
    __renderFrameJpeg?: (timeMs: number) => string;
  }
}

export function RenderStage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const payloadRef = useRef<RenderPayload | null>(null);

  useEffect(() => {
    let mounted = true;

    window.__loadRenderPayload = (payload: RenderPayload) => {
      payloadRef.current = payload;
    };

    window.__renderFrameAt = (timeMs: number) => {
      const canvas = canvasRef.current;
      const payload = payloadRef.current;
      if (!canvas || !payload) return;
      const ctx = canvas.getContext("2d", { alpha: false });
      if (!ctx) return;
      renderSceneFrame(ctx, payload, timeMs);
    };

    window.__renderFrameJpeg = (timeMs: number): string => {
      const canvas = canvasRef.current;
      const payload = payloadRef.current;
      if (!canvas || !payload) return "";
      const ctx = canvas.getContext("2d", { alpha: false });
      if (!ctx) return "";
      renderSceneFrame(ctx, payload, timeMs);
      return canvas.toDataURL("image/jpeg", 0.95);
    };

    const waitFonts = async () => {
      try {
        await document.fonts.ready;
        await Promise.allSettled([
          document.fonts.load('800 58px "Montserrat"'),
          document.fonts.load('700 46px "Space Grotesk"'),
          document.fonts.load('700 22px "JetBrains Mono"'),
        ]);
      } catch {
        // Ignore font load warning
      }
      if (mounted) {
        window.__renderStageReady = true;
      }
    };

    waitFonts();
    return () => {
      mounted = false;
      window.__renderStageReady = false;
    };
  }, []);

  return (
    <div className="w-[1080px] h-[1920px] bg-[#040812] overflow-hidden m-0 p-0">
      <canvas
        id="render-canvas"
        ref={canvasRef}
        width={STAGE_W}
        height={STAGE_H}
        className="block w-[1080px] h-[1920px]"
      />
    </div>
  );
}
