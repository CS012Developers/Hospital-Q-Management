import type { Patient, Department } from "./types";
export function queueOrder(
  patients: Patient[],
  priorityEnabled = true,
): Patient[] {
  const active = patients.filter((p) =>
    ["Booked", "Waiting", "Your turn soon"].includes(p.status),
  );
  const rank = (p: Patient) => {
    if (!priorityEnabled) return 0;
    return ({ "Pregnant woman": 0, "Elderly (60+)": 1, "Special needs": 2, None: 3 })[p.priority];
  };
  return [...active].sort(
    (a, b) =>
      rank(a) - rank(b) ||
      a.time.localeCompare(b.time) ||
      Number(a.token.split("-").at(-1)) - Number(b.token.split("-").at(-1)) ||
      a.arrival - b.arrival,
  );
}
export function estimateWait(
  patientsAhead: number,
  department: Department,
  delayMinutes = 0,
): number {
  return Math.max(0, patientsAhead * department.avgMinutes + delayMinutes);
}
export function leaveAt(
  callTime: Date,
  travelMinutes: number,
  bufferMinutes = 10,
): Date {
  return new Date(
    callTime.getTime() - (travelMinutes + bufferMinutes) * 60_000,
  );
}
export function formatTime(date: Date): string {
  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}
