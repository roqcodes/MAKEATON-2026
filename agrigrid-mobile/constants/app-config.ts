import { isSupabaseConfigured } from "@/lib/supabase";

/** Dharti Agri Rentals — matches ERP seed `organizations.id`. */
export const organizationId =
  process.env.EXPO_PUBLIC_ORGANIZATION_ID ?? "a1111111-1111-4111-8111-111111111111";

/** When true, skip Supabase auth and use `data/seed` snapshot (even if URL/key are set). */
export const isExplicitDemoMode = process.env.EXPO_PUBLIC_DEMO_MODE === "true";

export const useLiveBackend = isSupabaseConfigured && !isExplicitDemoMode;

export const shouldRequireAuth = useLiveBackend;