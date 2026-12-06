import type { Patient, Department } from "./types";
export function queueOrder(
  patients: Patient[],
  priorityEnabled = true,
): Patient[] {
  const active = patients.filter((p) =>
    ["Booked", "Waiting", "Your turn soon"].includes(p.status),
  );
  const rank = (p: Patient) =>
    priorityEnabled && p.priority !== "None" ? 0 : 1;
  return [...active].sort(
    (a, b) =>
      rank(a) - rank(b) ||
      a.time.localeCompare(b.time) ||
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
