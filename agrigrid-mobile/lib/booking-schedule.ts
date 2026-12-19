export const TIME_WINDOWS = [
  { id: "morning", label: "Morning (6–10 AM)" },
  { id: "afternoon", label: "Afternoon (12–4 PM)" },
  { id: "evening", label: "Evening (4–7 PM)" },
] as const;

export type TimeWindowId = (typeof TIME_WINDOWS)[number]["id"];

export function nextBookingDates(count = 14) {
  const out: { id: string; label: string; iso: string }[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = 1; i <= count; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    const iso = d.toISOString().slice(0, 10);
    out.push({
      id: iso,
      iso,
      label: d.toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
      }),
    });
  }
  return out;
}