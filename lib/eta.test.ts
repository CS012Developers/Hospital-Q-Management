import { describe, expect, it } from "vitest";
import { departments, seedPatients } from "./data";
import { estimateWait, leaveAt, queueOrder } from "./eta";
describe("queue ETA helpers", () => {
  it("calculates wait from people ahead, department duration, and delay", () => {
    expect(estimateWait(3, departments[0], 5)).toBe(29);
  });
  it("never returns a negative wait", () => {
    expect(estimateWait(0, departments[0], -10)).toBe(0);
  });
  it("orders priority patients before regular patients when enabled", () => {
    const q = queueOrder(
      seedPatients.filter((p) => p.department === "GM"),
      true,
    );
    expect(q[0].priority).not.toBe("None");
  });
  it("respects the disabled priority policy", () => {
    const q = queueOrder(
      seedPatients.filter((p) => p.department === "GM"),
      false,
    );
    expect(q[0].time).toBe("10:00");
  });
  it("subtracts travel and buffer from the call time", () => {
    const call = new Date("2026-12-06T10:00:00");
    expect(leaveAt(call, 20).getTime()).toBe(
      new Date("2026-12-06T09:30:00").getTime(),
    );
  });
});
