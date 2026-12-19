/** Dharti seed org — matches supabase/seed.sql */
export const DHARTI_ORG_ID = "a1111111-1111-4111-8111-111111111111";

export const DEFAULT_BIGHA_FACTOR = 0.625;

export function isDemoMode(): boolean {
  return process.env.NEXT_PUBLIC_AGRIGRID_DEMO_MODE === "true";
}

export function supabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}