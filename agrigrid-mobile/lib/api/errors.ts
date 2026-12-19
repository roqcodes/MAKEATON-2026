export function humanizeSupabaseError(message: string): string {
  if (message.includes("JWT") || message.includes("Not authenticated")) {
    return "Session expired — sign in again.";
  }
  if (message.includes("Row Level Security") || message.includes("Forbidden")) {
    return "You do not have access to this record.";
  }
  return message;
}