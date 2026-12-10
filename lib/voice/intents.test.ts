import { describe, expect, it } from "vitest";
import { matchVoiceIntent } from "./intents";

describe("English and Kannada voice intents", () => {
  it.each([
    ["What is my token status?", "token_status"],
    ["ನನ್ನ ಟೋಕನ್ ಸ್ಥಿತಿ", "token_status"],
    ["How many people ahead?", "people_ahead"],
    ["ಕಾಯುವ ಸಮಯ ಎಷ್ಟು", "estimated_wait"],
    ["ಯಾವಾಗ ಹೊರಡಬೇಕು", "leave_time"],
    ["Which room should I go to?", "doctor_room"],
  ] as const)("matches %s", (query, intent) => {
    expect(matchVoiceIntent(query)).toBe(intent);
  });
  it("returns unknown for an unrecognized request", () => {
    expect(matchVoiceIntent("open the weather page")).toBe("unknown");
  });
});
