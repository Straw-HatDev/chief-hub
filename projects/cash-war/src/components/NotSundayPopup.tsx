"use client";

import { useEffect } from "react";
import { Clock, Flame, X } from "lucide-react";
import { getNorthernIrelandTimeInfo } from "@/lib/format";

interface NotSundayPopupProps {
  isOpen: boolean;
  onClose: () => void;
}

export function NotSundayPopup({ isOpen, onClose }: NotSundayPopupProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const niTime = getNorthernIrelandTimeInfo();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-3.5 backdrop-blur-md sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="not-sunday-title"
        className="relative my-auto max-h-[calc(100dvh-1.75rem)] w-full max-w-xl overflow-y-auto rounded-[30px] bg-gradient-to-r from-amber-400 via-pink-500 to-cyan-400 p-[2px] shadow-[0_0_70px_rgba(245,185,66,0.35),0_0_90px_rgba(236,72,153,0.25)]"
      >
        <div className="relative rounded-[28px] bg-[#080b14] px-5 py-7 text-center sm:px-10 sm:py-10">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close popup"
            className="absolute right-4 top-4 rounded-xl border border-white/15 bg-white/5 p-2 text-slate-300 transition hover:border-white/30 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="mx-auto mb-5 inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-400/40 bg-gradient-to-br from-amber-400/25 via-rose-500/20 to-sky-500/20 shadow-[0_0_28px_rgba(245,185,66,0.35)]">
            <Flame className="h-7 w-7 text-amber-300" />
          </div>

          <h2
            id="not-sunday-title"
            className="font-display bg-gradient-to-r from-amber-300 via-rose-400 to-cyan-300 bg-clip-text text-2xl font-black uppercase leading-tight tracking-tight text-transparent drop-shadow-[0_0_24px_rgba(245,185,66,0.3)] sm:text-5xl"
          >
            ITS NOT SUNDAY, KEEP GRINDING SON!!
          </h2>

          <div className="mt-6 inline-flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-medium text-slate-300">
            <Clock className="h-3.5 w-3.5 text-amber-300" />
            <span>
              Northern Ireland Time:{" "}
              <strong className="text-white">{niTime.formattedTime}</strong>
            </span>
            <span className="hidden text-slate-500 sm:inline">•</span>
            <span className="text-amber-300">Opens Sunday 00:00–23:59</span>
          </div>

          <div className="mt-7">
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-2xl bg-gradient-to-r from-amber-300 via-pink-400 to-cyan-300 px-7 py-3 text-sm font-black uppercase tracking-wider text-slate-950 shadow-[0_0_28px_rgba(245,185,66,0.35)] transition hover:brightness-110 active:scale-[0.98] sm:w-auto"
            >
              Back to the Grind
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
