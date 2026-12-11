"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { StorageMode, SundayUpdateRecord } from "@/db/repository";
import { getNorthernIrelandTimeInfo } from "@/lib/format";
import { NotSundayPopup } from "./NotSundayPopup";
import { SundayUpdateModal } from "./SundayUpdateModal";

interface CashWarContextValue {
  updates: SundayUpdateRecord[];
  storageMode: StorageMode;
  loading: boolean;
  hydrated: boolean;
  isModalOpen: boolean;
  editingEntry: SundayUpdateRecord | null;
  openCreateModal: () => void;
  openEditModal: (entry: SundayUpdateRecord) => void;
  closeModal: () => void;
  refreshUpdates: () => Promise<void>;
  hydrateInitialUpdates: (
    initialUpdates: SundayUpdateRecord[],
    initialStorageMode: StorageMode
  ) => void;
  showToast: (message: string, variant?: "success" | "error") => void;
}

const CashWarContext = createContext<CashWarContextValue | null>(null);

export function CashWarProvider({ children }: { children: ReactNode }) {
  const [updates, setUpdates] = useState<SundayUpdateRecord[]>([]);
  const [storageMode, setStorageMode] = useState<StorageMode>("sqlite");
  const [loading, setLoading] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isNotSundayOpen, setIsNotSundayOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<SundayUpdateRecord | null>(
    null
  );
  const [toast, setToast] = useState<{
    message: string;
    variant: "success" | "error";
  } | null>(null);

  const showToast = useCallback(
    (message: string, variant: "success" | "error" = "success") => {
      setToast({ message, variant });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const refreshUpdates = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/updates", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to fetch updates");
      const data = (await res.json()) as {
        updates: SundayUpdateRecord[];
        storageMode: StorageMode;
      };
      setUpdates(data.updates);
      setStorageMode(data.storageMode);
      setHydrated(true);
    } catch (err) {
      console.error(err);
      showToast("Could not refresh leaderboard data.", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  const hydrateInitialUpdates = useCallback(
    (
      initialUpdates: SundayUpdateRecord[],
      initialStorageMode: StorageMode
    ) => {
      setUpdates(initialUpdates);
      setStorageMode(initialStorageMode);
      setHydrated(true);
    },
    []
  );

  const openCreateModal = useCallback(() => {
    const { isSunday } = getNorthernIrelandTimeInfo();
    if (!isSunday) {
      setIsNotSundayOpen(true);
      return;
    }
    setEditingEntry(null);
    setIsModalOpen(true);
  }, []);

  const openEditModal = useCallback((entry: SundayUpdateRecord) => {
    setEditingEntry(entry);
    setIsModalOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setIsModalOpen(false);
    setEditingEntry(null);
  }, []);

  const value = useMemo<CashWarContextValue>(
    () => ({
      updates,
      storageMode,
      loading,
      hydrated,
      isModalOpen,
      editingEntry,
      openCreateModal,
      openEditModal,
      closeModal,
      refreshUpdates,
      hydrateInitialUpdates,
      showToast,
    }),
    [
      updates,
      storageMode,
      loading,
      hydrated,
      isModalOpen,
      editingEntry,
      openCreateModal,
      openEditModal,
      closeModal,
      refreshUpdates,
      hydrateInitialUpdates,
      showToast,
    ]
  );

  return (
    <CashWarContext.Provider value={value}>
      {children}
      <SundayUpdateModal />
      <NotSundayPopup
        isOpen={isNotSundayOpen}
        onClose={() => setIsNotSundayOpen(false)}
      />
      {toast && (
        <div
          role="status"
          className={`fixed bottom-4 left-4 right-4 z-50 rounded-xl border px-4 py-2.5 text-center text-sm font-semibold shadow-2xl backdrop-blur-md transition sm:bottom-5 sm:left-auto sm:right-5 sm:max-w-sm sm:text-left ${
            toast.variant === "error"
              ? "border-rose-400/40 bg-rose-950/90 text-rose-100"
              : "border-emerald-400/40 bg-emerald-950/90 text-emerald-100"
          }`}
        >
          {toast.message}
        </div>
      )}
    </CashWarContext.Provider>
  );
}

export function useCashWar() {
  const ctx = useContext(CashWarContext);
  if (!ctx) {
    throw new Error("useCashWar must be used inside CashWarProvider");
  }
  return ctx;
}
