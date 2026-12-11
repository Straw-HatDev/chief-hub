import React, { useEffect } from "react";
import { AlertTriangle, Power, ShieldAlert, X } from "lucide-react";

interface HubConfirmModalProps {
  isOpen: boolean;
  isCurrentlyActive: boolean;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const HubConfirmModal: React.FC<HubConfirmModalProps> = ({
  isOpen,
  isCurrentlyActive,
  busy,
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) {
        onCancel();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, busy, onCancel]);

  if (!isOpen) return null;

  const isDeactivating = isCurrentlyActive;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
      onClick={() => {
        if (!busy) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="hub-confirm-title"
        className={`glass-panel rounded-2xl max-w-md w-full p-6 shadow-2xl border transition-all ${
          isDeactivating
            ? "border-rose-400/45 shadow-[0_0_40px_rgba(244,63,94,0.18)]"
            : "border-[#00E5FF]/45 shadow-[0_0_40px_rgba(0,229,255,0.18)]"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 ${
                isDeactivating
                  ? "bg-rose-500/15 border-rose-400/40 text-rose-400"
                  : "bg-cyan-500/15 border-cyan-400/40 text-[#00E5FF]"
              }`}
            >
              {isDeactivating ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <Power className="w-5 h-5" />
              )}
            </div>
            <div>
              <span
                className={`text-[10px] font-mono uppercase tracking-[0.16em] font-bold ${
                  isDeactivating ? "text-rose-400" : "text-[#00E5FF]"
                }`}
              >
                {isDeactivating ? "CONFIRM DEACTIVATION" : "CONFIRM ACTIVATION"}
              </span>
              <h3
                id="hub-confirm-title"
                className="font-display text-lg font-bold text-slate-100 leading-snug mt-0.5"
              >
                {isDeactivating
                  ? "Are you sure you want to deactivate the Hub?"
                  : "Are you sure you want to activate the Hub?"}
              </h3>
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            aria-label="Close confirmation dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800/80 disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 rounded-xl bg-[#050914]/90 p-3.5 hairline-border text-xs text-slate-300 leading-relaxed space-y-2">
          {isDeactivating ? (
            <>
              <p>
                Deactivating switches 2D Studio to{" "}
                <span className="font-mono font-bold text-slate-200">STANDBY</span> and pauses the
                autonomous Idea Generator &amp; Best-of-3 Auto-Builder schedulers.
              </p>
              <p className="flex items-start gap-2 text-amber-300 font-medium">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                <span>
                  All Right HUD session token counters and Session Uptime will immediately{" "}
                  <strong className="text-rose-300">hard-reset to 0</strong>.
                </span>
              </p>
            </>
          ) : (
            <p>
              Activating brings 2D Studio{" "}
              <span className="font-mono font-bold text-emerald-300">ONLINE</span>, arms the{" "}
              <span className="text-[#00E5FF] font-semibold">5-minute 3-Script Idea Generator</span> and{" "}
              <span className="text-[#A855F7] font-semibold">5-minute Best-of-3 Auto-Build</span>{" "}
              timers, and begins live session telemetry tracking.
            </p>
          )}
        </div>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="px-4 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-xs font-display font-semibold text-slate-300 border border-slate-600/35 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-display font-bold tracking-wider uppercase transition-all disabled:opacity-50 ${
              isDeactivating
                ? "bg-gradient-to-r from-rose-500 to-amber-500 text-[#04070F] shadow-[0_0_24px_rgba(244,63,94,0.4)] hover:brightness-110"
                : "bg-gradient-to-r from-[#00E5FF] to-emerald-400 text-[#04070F] shadow-[0_0_24px_rgba(0,229,255,0.4)] hover:brightness-110"
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            {busy
              ? isDeactivating
                ? "Resetting..."
                : "Activating..."
              : isDeactivating
              ? "Yes, Deactivate & Reset"
              : "Yes, Activate Hub"}
          </button>
        </div>
      </div>
    </div>
  );
};
