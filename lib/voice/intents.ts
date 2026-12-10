export type VoiceIntent =
  | "token_status"
  | "position"
  | "people_ahead"
  | "estimated_wait"
  | "now_serving"
  | "leave_time"
  | "doctor_room"
  | "unknown";

const phrases: Record<Exclude<VoiceIntent, "unknown">, string[]> = {
  token_status: ["token status", "my token", "ಟೋಕನ್ ಸ್ಥಿತಿ", "ನನ್ನ ಟೋಕನ್"],
  position: ["my position", "queue position", "ನನ್ನ ಸ್ಥಾನ", "ಸರದಿಯಲ್ಲಿ ನನ್ನ ಸ್ಥಾನ"],
  people_ahead: ["people ahead", "how many ahead", "ನನಗಿಂತ ಮುಂದೆ ಎಷ್ಟು", "ಮುಂದೆ ಎಷ್ಟು ಜನ"],
  estimated_wait: ["estimated wait", "how long", "waiting time", "ಎಷ್ಟು ಸಮಯ", "ಕಾಯುವ ಸಮಯ"],
  now_serving: ["now serving", "being served", "ಈಗ ನಡೆಯುತ್ತಿರುವ ಟೋಕನ್", "ಈಗ ಯಾರಿಗೆ"],
  leave_time: ["when should i leave", "when to leave", "ಯಾವಾಗ ಹೊರಡಬೇಕು", "ಯಾವಾಗ ಹೊರಡಲಿ"],
  doctor_room: ["which doctor", "which room", "doctor name", "ಯಾವ ವೈದ್ಯರು", "ಯಾವ ಕೊಠಡಿ"],
};

export function matchVoiceIntent(transcript: string): VoiceIntent {
  const normalized = transcript.toLocaleLowerCase().normalize("NFC").trim();
  if (!normalized) return "unknown";
  for (const [intent, matches] of Object.entries(phrases) as [Exclude<VoiceIntent, "unknown">, string[]][]) {
    if (matches.some((phrase) => normalized.includes(phrase.toLocaleLowerCase().normalize("NFC")))) return intent;
  }
  return "unknown";
}
