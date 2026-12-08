import { departments, seedPatients, departmentById, hospitals as demoHospitals, demoUsers } from "./data";
import { estimateWait, queueOrder } from "./eta";
import type { Patient, DepartmentId, Priority, Status, Hospital, AppUser } from "./types";
const KEY = "heal-campus-queue-v1";
export type QueueState = {
  patients: Patient[];
  hospitals: Hospital[];
  users: AppUser[];
  currentUser: AppUser | null;
  gracePeriod: number;
  priorityEnabled: boolean;
  dark: boolean;
  language: "en" | "kn";
  audio: boolean;
};
export const initialState: QueueState = {
  patients: seedPatients,
  hospitals: demoHospitals,
  users: demoUsers,
  currentUser: null,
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
    if (!s) return initialState;
    const saved = JSON.parse(s) as Partial<QueueState>;
    const patients = (saved.patients ?? seedPatients).map((p: any) => ({
      ...p,
      hospitalId: p.hospitalId ?? "victoria",
      departmentId: p.departmentId ?? p.department,
      doctorId: p.doctorId ?? ("vic-" + String(p.department).toLowerCase() + "-1"),
    }));
    const currentUser = localStorage.getItem("currentUser");
    let parsedUser: AppUser | null = null;
    try { parsedUser = currentUser ? JSON.parse(currentUser) as AppUser : saved.currentUser ?? null; } catch { parsedUser = null; }
    return { ...initialState, ...saved, patients, hospitals: saved.hospitals ?? demoHospitals, users: saved.users ?? demoUsers, currentUser: parsedUser };
  } catch {
    return initialState;
  }
}
export function saveState(s: QueueState) {
  if (typeof window !== "undefined") {
    localStorage.setItem(KEY, JSON.stringify(s));
    if (s.currentUser) localStorage.setItem("currentUser", JSON.stringify(s.currentUser));
    else localStorage.removeItem("currentUser");
  }
}
export function getDepartmentStats(patients: Patient[], id: DepartmentId, hospitalId?: string) {
  const rows = patients.filter((p) => p.departmentId === id && (!hospitalId || p.hospitalId === hospitalId));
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
    hospitalId: string;
    departmentId: DepartmentId;
    doctorId: string;
    time: string;
    date: string;
    priority: Priority;
    travel: number;
  },
  patients: Patient[],
): Patient {
  const d = departmentById(input.department),
    count =
      patients.filter((p) => p.hospitalId === input.hospitalId && p.departmentId === input.departmentId).length + 1;
  return {
    id: `p${Date.now()}`,
    token: `${input.departmentId}-${String(count).padStart(3, "0")}`,
    ...input,
    status: "Waiting",
    arrival: Date.now(),
    delay: 0,
    predictedWait: estimateWait(
      getDepartmentStats(patients, input.departmentId, input.hospitalId).waiting,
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
