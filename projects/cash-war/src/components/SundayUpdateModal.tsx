"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Calendar, Check, Sparkles, X } from "lucide-react";
import type { Brother } from "@/db/repository";
import { getMostRecentSunday } from "@/lib/format";
import { useCashWar } from "./CashWarProvider";

export function SundayUpdateModal() {
  const { isModalOpen, editingEntry, closeModal, refreshUpdates, showToast } =
    useCashWar();

  const [brother, setBrother] = useState<Brother>("Luke");
  const [sundayDate, setSundayDate] = useState<string>(getMostRecentSunday());
  const [amountInput, setAmountInput] = useState<string>("");
  const [note, setNote] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isModalOpen) return;

    if (editingEntry) {
      setBrother(editingEntry.brother);
      setSundayDate(editingEntry.sundayDate);
      setAmountInput(editingEntry.amount.toFixed(2));
      setNote(editingEntry.note);
    } else {
      setBrother("Luke");
      setSundayDate(getMostRecentSunday());
      setAmountInput("");
      setNote("");
    }
    setError(null);
  }, [isModalOpen, editingEntry]);

  useEffect(() => {
    if (!isModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeModal();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isModalOpen, closeModal]);

  if (!isModalOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedAmount = Number(amountInput);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError("Enter a valid GBP amount greater than £0.00.");
      return;
    }

    if (note.trim().length < 3) {
      setError("Describe how you figured it out to earn this amount.");
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = editingEntry
        ? `/api/updates/${editingEntry.id}`
        : "/api/updates";
      const method = editingEntry ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brother,
          sundayDate,
          amount: parsedAmount,
          note: note.trim(),
        }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to save Sunday update.");
        return;
      }

      await refreshUpdates();
      showToast(
        editingEntry
          ? "Sunday update edited!"
          : `Logged £${parsedAmount.toFixed(2)} for ${brother}!`
      );
      closeModal();
    } catch (err) {
      console.error(err);
      setError("Network error while saving update.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-3.5 backdrop-blur-sm sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeModal();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sunday-modal-title"
        className="relative my-auto max-h-[calc(100dvh-1.75rem)] w-full max-w-lg overflow-y-auto rounded-3xl border border-amber-400/25 bg-[#0d121f] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.85)] sm:p-7"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.16em] text-amber-300">
              <Sparkles className="h-3 w-3" />
              Sunday Check-In
            </span>
            <h2
              id="sunday-modal-title"
              className="font-display mt-2 text-2xl font-bold text-white"
            >
              {editingEntry ? "Edit Sunday Update" : "Log Sunday Update"}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeModal}
            aria-label="Close modal"
            className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-400 transition hover:border-white/20 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Who */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.14em] text-slate-300">
              Who Earned It?
            </label>
            <div className="grid grid-cols-2 gap-3">
              {(["Luke", "Dylan"] as const).map((name) => {
                const selected = brother === name;
                const accent =
                  name === "Luke"
                    ? selected
                      ? "border-sky-400 bg-sky-400/15 text-sky-200 shadow-[0_0_20px_rgba(56,189,248,0.2)]"
                      : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-sky-400/40"
                    : selected
                      ? "border-emerald-400 bg-emerald-400/15 text-emerald-200 shadow-[0_0_20px_rgba(52,211,153,0.2)]"
                      : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-emerald-400/40";

                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setBrother(name)}
                    className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-left font-display text-base font-bold transition ${accent}`}
                  >
                    <span>{name}</span>
                    {selected && <Check className="h-4 w-4" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sunday Date & Amount (£) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="sunday-date"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-slate-300"
              >
                Sunday Date
              </label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="sunday-date"
                  type="date"
                  required
                  value={sundayDate}
                  onChange={(e) => setSundayDate(e.target.value)}
                  className="w-full min-w-0 appearance-none rounded-xl border border-white/15 bg-[#070a12] py-2.5 pl-10 pr-3 text-base text-white outline-none transition focus:border-amber-400 sm:text-sm"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="amount-gbp"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-slate-300"
              >
                Amount Earned (£)
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono-num text-base font-bold text-amber-300">
                  £
                </span>
                <input
                  id="amount-gbp"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  placeholder="0.00"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  className="font-mono-num w-full rounded-xl border border-white/15 bg-[#070a12] py-2.5 pl-8 pr-3 text-base font-semibold text-white outline-none transition placeholder:text-slate-600 focus:border-amber-400 sm:text-sm"
                />
              </div>
            </div>
          </div>

          {/* How You Figured It Out */}
          <div>
            <label
              htmlFor="hustle-note"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-slate-300"
            >
              How You Figured It Out
            </label>
            <textarea
              id="hustle-note"
              rows={3}
              required
              placeholder="Explain the hustle, build, freelance gig, or flip you figured out yourself (no jobs, no trading)..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-[#070a12] px-3.5 py-2.5 text-base text-white outline-none transition placeholder:text-slate-500 focus:border-amber-400 sm:text-sm"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-200">
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
            <button
              type="button"
              onClick={closeModal}
              className="w-full rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-white/5 hover:text-white sm:w-auto"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-500 px-5 py-2.5 text-sm font-extrabold text-slate-950 shadow-[0_0_24px_rgba(245,185,66,0.35)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {submitting
                ? "Saving..."
                : editingEntry
                  ? "Save Changes"
                  : "Submit Update"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
