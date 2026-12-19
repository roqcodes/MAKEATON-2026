/**
 * Supabase Database types.
 * Regenerate after schema changes:
 *   npm run db:types
 * (requires SUPABASE_PROJECT_ID and supabase CLI logged in)
 */
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: Record<string, { Row: Record<string, unknown>; Insert: Record<string, unknown>; Update: Record<string, unknown> }>;
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, string>;
  };
};