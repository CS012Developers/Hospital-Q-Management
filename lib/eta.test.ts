import { describe, expect, it } from "vitest";
import { estimateWait, leaveAt } from "./eta";
describe("queue ETA helpers", () => {
  it("calculates wait from people ahead, department duration, and delay", () => {
    expect(estimateWait(3, { avgMinutes: 8 } as import("./types").Department, 5)).toBe(29);
  });
  it("never returns a negative wait", () => {
    expect(estimateWait(0, { avgMinutes: 8 } as import("./types").Department, -10)).toBe(0);
  });
  it("subtracts travel and buffer from the call time", () => {
    const call = new Date("2026-12-06T10:00:00");
    expect(leaveAt(call, 20).getTime()).toBe(
      new Date("2026-12-06T09:30:00").getTime(),
    );
  });
});
