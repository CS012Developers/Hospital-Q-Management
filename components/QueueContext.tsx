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
};
const Context = createContext<Ctx | null>(null);
export function QueueProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<QueueState>(initialState);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    setState(loadState());
    const timer = setInterval(() => setTick((n) => n + 1), 5000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    saveState(state);
  }, [state]);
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
    () => ({ ...state, t, setPatients, patch, tick }),
    [state, t, setPatients, patch, tick],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useQueue() {
  const v = useContext(Context);
  if (!v) throw new Error("useQueue must be inside QueueProvider");
  return v;
}
