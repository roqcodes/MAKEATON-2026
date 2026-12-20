import type { WorkOrderStatus } from "@/lib/domain/operations";

export function formatWhen(value: string | undefined): string {
  if (!value) return "Time TBC";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Time TBC";
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function isSameDay(value: string | undefined, now = new Date()): boolean {
  if (!value) return false;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  return (
    date.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" }) ===
    now.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })
  );
}

export function greetingFor(now = new Date()): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(now),
  );
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function jobStatusLabel(status: WorkOrderStatus): string {
  switch (status) {
    case "scheduled":
      return "Ready";
    case "in_progress":
      return "In field";
    case "paused":
      return "Paused";
    case "disputed":
      return "Dispute";
    case "completed":
      return "Done";
    case "cancelled":
      return "Cancelled";
    default:
      return "Draft";
  }
}

export function phoneHref(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10) return null;
  return `tel:+${digits.startsWith("91") ? digits : `91${digits}`}`;
}

export function whatsappHref(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10) return null;
  const full = digits.startsWith("91") ? digits : `91${digits}`;
  return `https://wa.me/${full}`;
}
