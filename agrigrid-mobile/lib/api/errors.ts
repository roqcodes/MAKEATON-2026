export function humanizeSupabaseError(message: string): string {
  if (message.includes("JWT")) return "Session expired — sign in again.";
  if (message.includes("Row Level Security")) return "You do not have access to this record.";
  return message;
}