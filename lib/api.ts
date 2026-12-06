import { departments, seedPatients, departmentById } from "./data";
import { estimateWait, queueOrder } from "./eta";
import type { Patient, DepartmentId, Priority, Status } from "./types";
const KEY = "heal-campus-queue-v1";
export type QueueState = {
  patients: Patient[];
  gracePeriod: number;
  priorityEnabled: boolean;
  dark: boolean;
  language: "en" | "kn";
  audio: boolean;
};
export const initialState: QueueState = {
  patients: seedPatients,
  gracePeriod: 5,
  priorityEnabled: true,
  dark: false,
  language: "en",
  audio: false,
};
export function loadState(): QueueState {
  if (typeof window === "undefined") return initialState;
  try {
    const s = localStorage.getItem(KEY);
    return s ? { ...initialState, ...JSON.parse(s) } : initialState;
  } catch {
    return initialState;
  }
}
export function saveState(s: QueueState) {
  if (typeof window !== "undefined")
    localStorage.setItem(KEY, JSON.stringify(s));
}
export function getDepartmentStats(patients: Patient[], id: DepartmentId) {
  const rows = patients.filter((p) => p.department === id);
  return {
    waiting: rows.filter((p) =>
      ["Waiting", "Booked", "Your turn soon"].includes(p.status),
    ).length,
    now: rows.find((p) => p.status === "Now serving"),
    next: queueOrder(rows).slice(0, 5),
    delay: Math.max(0, ...rows.map((p) => p.delay)),
  };
}
export function createPatient(
  input: {
    name: string;
    age: number;
    phone: string;
    department: DepartmentId;
    time: string;
    date: string;
    priority: Priority;
    travel: number;
  },
  patients: Patient[],
): Patient {
  const d = departmentById(input.department),
    count =
      patients.filter((p) => p.department === input.department).length + 1;
  return {
    id: `p${Date.now()}`,
    token: `${d.id}-${String(count).padStart(3, "0")}`,
    ...input,
    status: "Waiting",
    arrival: Date.now(),
    delay: 0,
    predictedWait: estimateWait(
      getDepartmentStats(patients, input.department).waiting,
      d,
    ),
    source: "Appointment",
  };
}
export function setStatus(
  patients: Patient[],
  id: string,
  status: Status,
): Patient[] {
  return patients.map((p) =>
    p.id === id
      ? {
          ...p,
          status,
          calledAt: status === "Now serving" ? Date.now() : undefined,
        }
      : p,
  );
}
