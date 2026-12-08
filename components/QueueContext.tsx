"use client";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import en from "@/messages/en.json";
import kn from "@/messages/kn.json";
import { initialState, loadState, saveState, type QueueState } from "@/lib/api";
import type { Patient } from "@/lib/types";
type Ctx = QueueState & {
  t: (key: keyof typeof en) => string;
  setPatients: React.Dispatch<React.SetStateAction<Patient[]>>;
  patch: (p: Partial<QueueState>) => void;
  tick: number;
  hydrated: boolean;
};
const Context = createContext<Ctx | null>(null);
export function QueueProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<QueueState>(initialState);
  const [hydrated, setHydrated] = useState(false);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    setState(loadState());
    setHydrated(true);
    const refresh = (event: StorageEvent) => {
    if ((event.key === "heal-campus-queue-v1" && event.newValue) || event.key === "currentUser") setState(loadState());
    };
    window.addEventListener("storage", refresh);
    const timer = setInterval(() => setTick((n) => n + 1), 5000);
    return () => { clearInterval(timer); window.removeEventListener("storage", refresh); };
  }, []);
  useEffect(() => {
    if (hydrated) saveState(state);
  }, [state, hydrated]);
  useEffect(() => {
    if (hydrated) document.documentElement.lang = state.language === "kn" ? "kn" : "en";
  }, [state.language, hydrated]);
  const patch = useCallback(
    (p: Partial<QueueState>) => setState((s) => ({ ...s, ...p })),
    [],
  );
  const setPatients = useCallback(
    (next: React.SetStateAction<Patient[]>) =>
      setState((s) => ({
        ...s,
        patients: typeof next === "function" ? next(s.patients) : next,
      })),
    [],
  );
  const t = useCallback(
    (key: keyof typeof en) =>
      ((state.language === "kn" ? kn : en) as Record<string, string>)[key] ??
      en[key],
    [state.language],
  );
  const value = useMemo(
    () => ({ ...state, t, setPatients, patch, tick, hydrated }),
    [state, t, setPatients, patch, tick, hydrated],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useQueue() {
  const v = useContext(Context);
  if (!v) throw new Error("useQueue must be inside QueueProvider");
  return v;
}
