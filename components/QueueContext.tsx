"use client";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import en from "@/messages/en.json";
import kn from "@/messages/kn.json";
import { initialState, loadQueueData, loadState, persistPatientChanges, saveState, subscribeQueueChanges, type QueueState } from "@/lib/api";
import type { DepartmentId, Patient } from "@/lib/types";
type Ctx = QueueState & {
  t: (key: keyof typeof en) => string;
  setPatients: React.Dispatch<React.SetStateAction<Patient[]>>;
  patch: (p: Partial<QueueState>) => void;
  tick: number;
  hydrated: boolean;
  refreshData: () => Promise<void>;
};
const Context = createContext<Ctx | null>(null);
export function QueueProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<QueueState>(initialState);
  const stateRef = useRef(state);
  const [hydrated, setHydrated] = useState(false);
  const [tick, setTick] = useState(0);
  const refreshData = useCallback(async () => {
    const snapshot = await loadQueueData();
    if (snapshot) setState((current) => {
      const next = { ...current, ...snapshot };
      stateRef.current = next;
      return next;
    });
  }, []);
  useEffect(() => {
    const savedState = loadState();
    document.documentElement.dataset.theme = savedState.dark ? "dark" : "light";
    document.documentElement.style.colorScheme = savedState.dark
      ? "dark"
      : "light";
    stateRef.current = savedState;
    setState(savedState);
    let active = true;
    const reload = async () => {
      let profile: { id: string; name: string; phone: string | null; username: string | null; role: "patient" | "staff" | "admin"; hospital_id: string | null; department_id: string | null; language: "en" | "kn"; theme: "light" | "dark" } | null = null;
      try {
        const response = await fetch("/api/auth/me", { cache: "no-store" });
        if (response.ok) profile = (await response.json()).user;
      } catch (error) { console.error("CareQueue session failed to load:", error); }
      if (!active) return;
      setState((current) => {
        const next = { ...current, currentUser: profile ? {
          id: profile.id, name: profile.name, phone: profile.phone ?? "", username: profile.username ?? profile.phone ?? "",
          role: profile.role, hospitalId: profile.hospital_id ?? "", departmentId: (profile.department_id as DepartmentId | null) ?? null,
        } : null, language: current.language, dark: current.dark };
        stateRef.current = next; return next;
      });
      document.documentElement.dataset.theme = stateRef.current.dark ? "dark" : "light";
      document.documentElement.style.colorScheme = stateRef.current.dark ? "dark" : "light";
      setHydrated(true);
      try {
        const snapshot = await loadQueueData();
        if (active && snapshot) setState((current) => { const next = { ...current, ...snapshot }; stateRef.current = next; return next; });
      } catch (error) { console.error("CareQueue queue data failed to load:", error); }
    };
    void reload().catch((error) => {
      console.error("CareQueue session hydration failed:", error);
      if (active) setHydrated(true);
    });
    const unsubscribe = subscribeQueueChanges(() => { void reload(); });
    const timer = setInterval(() => setTick((n) => n + 1), 5000);
    return () => {
      active = false;
      clearInterval(timer);
      unsubscribe();
    };
  }, []);
  useEffect(() => {
    if (hydrated) saveState(state);
  }, [state, hydrated]);
  useEffect(() => {
    if (hydrated)
      document.documentElement.lang = state.language === "kn" ? "kn" : "en";
  }, [state.language, hydrated]);
  const patch = useCallback((p: Partial<QueueState>) => {
    if (typeof p.dark === "boolean") {
      document.documentElement.dataset.theme = p.dark ? "dark" : "light";
      document.documentElement.style.colorScheme = p.dark ? "dark" : "light";
    }
    setState((s) => {
      const next = { ...s, ...p };
      stateRef.current = next;
      return next;
    });
  }, []);
  const setPatients = useCallback(
    (next: React.SetStateAction<Patient[]>) => {
      const before = stateRef.current.patients;
      const patients = typeof next === "function" ? next(before) : next;
      const updated = { ...stateRef.current, patients };
      stateRef.current = updated;
      setState(updated);
      void persistPatientChanges(before, patients)
        .then(refreshData)
        .catch(() => {
          void refreshData();
          window.dispatchEvent(new Event("carequeue-write-failed"));
        });
    },
    [refreshData],
  );
  const t = useCallback(
    (key: keyof typeof en) =>
      ((state.language === "kn" ? kn : en) as Record<string, string>)[key] ??
      en[key],
    [state.language],
  );
  const value = useMemo(
    () => ({ ...state, t, setPatients, patch, tick, hydrated, refreshData }),
    [state, t, setPatients, patch, tick, hydrated, refreshData],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useQueue() {
  const v = useContext(Context);
  if (!v) throw new Error("useQueue must be inside QueueProvider");
  return v;
}
