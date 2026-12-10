export type QueueStatus =
  | "booked"
  | "waiting"
  | "called"
  | "in_consultation"
  | "completed"
  | "no_show"
  | "cancelled";

export type QueueEntry = {
  id: string;
  hospitalId: string;
  departmentId: string;
  date: string;
  token: string;
  tokenNumber: number;
  slotTime: string;
  priority: "none" | "elderly" | "pregnant" | "special_needs";
  status: QueueStatus;
  reportedDelayMinutes: number;
};

/** Find a booking in the shared Patient store by token variant or phone number. */
export function findToken(input: string, patients: Patient[]): Patient | null {
  const normalized = input.trim().toUpperCase().replace(/\s+/g, "");
  if (!normalized) return null;

  const tokenMatch = /^([A-Z]+)-?0*(\d+)$/.exec(normalized);
  if (tokenMatch) {
    const [, department, number] = tokenMatch;
    const matches = patients.filter((patient) => {
      const saved = /^([A-Z]+)-?0*(\d+)$/i.exec(patient.token.trim().replace(/\s+/g, ""));
      return saved?.[1].toUpperCase() === department && Number(saved?.[2]) === Number(number);
    });
    if (matches.length) {
      // Legacy data could contain the same department token at two hospitals.
      // Prefer the newest saved record until all old collisions age out.
      return matches.sort((left, right) => right.date.localeCompare(left.date) || right.arrival - left.arrival)[0];
    }
  }

  const phone = normalized.replace(/\D/g, "");
  if (!phone) return null;
  return patients
    .filter((patient) => patient.phone.replace(/\D/g, "") === phone && !["Completed", "Missed"].includes(patient.status))
    .sort((left, right) => right.date.localeCompare(left.date) || right.arrival - left.arrival)[0] ?? null;
}

const priorityRank: Record<QueueEntry["priority"], number> = {
  pregnant: 0,
  elderly: 1,
  special_needs: 2,
  none: 3,
};

export function orderWaitingQueue(entries: QueueEntry[]): QueueEntry[] {
  return entries
    .filter((entry) => entry.status === "waiting")
    .slice()
    .sort(
      (left, right) =>
        priorityRank[left.priority] - priorityRank[right.priority] ||
        left.slotTime.localeCompare(right.slotTime) ||
        left.tokenNumber - right.tokenNumber,
    );
}

export function getQueuePosition(
  appointment: QueueEntry,
  appointments: QueueEntry[],
): number | null {
  if (appointment.status !== "waiting") return null;
  const sameQueue = appointments.filter(
    (entry) =>
      entry.hospitalId === appointment.hospitalId &&
      entry.departmentId === appointment.departmentId &&
      entry.date === appointment.date,
  );
  const position = orderWaitingQueue(sameQueue).findIndex(
    (entry) => entry.id === appointment.id,
  );
  return position < 0 ? null : position + 1;
}

export function estimateQueueWait(
  peopleAhead: number,
  averageConsultMinutes: number,
  reportedDelayMinutes: number,
): number {
  return Math.max(
    0,
    peopleAhead * averageConsultMinutes + reportedDelayMinutes,
  );
}
import type { Patient } from "./types";

