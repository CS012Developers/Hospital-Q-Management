import { describe, expect, it } from "vitest";
import { estimateQueueWait, getQueuePosition, orderWaitingQueue, type QueueEntry } from "./queue";

const row = (overrides: Partial<QueueEntry> & Pick<QueueEntry, "id">): QueueEntry => ({
  hospitalId: "hospital-a", departmentId: "GM", date: "2026-12-09",
  token: overrides.id, tokenNumber: 1, slotTime: "10:00", priority: "none",
  status: "waiting", reportedDelayMinutes: 0, ...overrides,
});

describe("database queue rules", () => {
  it("filters to waiting entries and ranks priority, slot, then token", () => {
    const ordered = orderWaitingQueue([
      row({ id: "regular", tokenNumber: 1, priority: "none" }),
      row({ id: "special", tokenNumber: 2, priority: "special_needs" }),
      row({ id: "elderly", tokenNumber: 3, priority: "elderly" }),
      row({ id: "pregnant", tokenNumber: 4, priority: "pregnant" }),
      row({ id: "done", status: "completed", priority: "pregnant" }),
    ]);
    expect(ordered.map((item) => item.id)).toEqual(["pregnant", "elderly", "special", "regular"]);
  });

  it("computes position only within the same hospital, department and date", () => {
    const target = row({ id: "mine", tokenNumber: 2, slotTime: "11:00" });
    const appointments = [row({ id: "ahead", slotTime: "10:00" }), target,
      row({ id: "other-date", date: "2026-12-10", slotTime: "09:00" })];
    expect(getQueuePosition(target, appointments)).toBe(2);
  });

  it("adds departmental duration and delay to estimated wait", () => {
    expect(estimateQueueWait(3, 8, 5)).toBe(29);
  });
});
