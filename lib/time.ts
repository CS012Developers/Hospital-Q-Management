/** Formats a stored 24-hour slot as text without converting it through Date/UTC. */
export function formatSlot(slot: string): string {
  const match = /^(\d{2}):(\d{2})$/.exec(slot);
  if (!match) return slot;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return slot;
  const period = hour < 12 ? "AM" : "PM";
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${match[2]} ${period}`;
}

export function subtractMinutesFromSlot(slot: string, minutes: number): string {
  const match = /^(\d{2}):(\d{2})$/.exec(slot);
  if (!match) return slot;
  const total = Number(match[1]) * 60 + Number(match[2]) - minutes;
  const normalized = ((total % 1440) + 1440) % 1440;
  return `${String(Math.floor(normalized / 60)).padStart(2, "0")}:${String(normalized % 60).padStart(2, "0")}`;
}

export function localDateInputValue(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function localTimeInputValue(date = new Date()): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}
