import { describe, expect, it } from "vitest";
import { formatSlot } from "./time";

describe("formatSlot", () => {
  it("preserves every appointment slot from 09:00 through 17:00", () => {
    for (let hour = 9; hour <= 17; hour += 1) {
      for (const minute of ["00", "30"]) {
        const slot = `${String(hour).padStart(2, "0")}:${minute}`;
        const suffix = hour < 12 ? "AM" : "PM";
        const displayHour = hour % 12 || 12;
        expect(formatSlot(slot)).toBe(`${displayHour}:${minute} ${suffix}`);
      }
    }
  });
});
