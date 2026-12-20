import type { Session, User } from "@supabase/supabase-js";
import { create } from "zustand";
import { shouldRequireAuth } from "@/constants/app-config";
import { syncFarmerProfileFromErp } from "@/lib/api/farmer-profile";
import { supabase } from "@/lib/supabase";

type AuthResult = { ok: boolean; error?: string; needsEmailConfirm?: boolean };

type AuthState = {
  session: Session | null;
  user: User | null;
  authReady: boolean;
  authError: string | null;
  customerId: string | null;
  setSession: (session: Session | null) => void;
  initAuth: () => () => void;
  signInWithEmail: (email: string, password: string) => Promise<AuthResult>;
  signUpWithEmail: (email: string, password: string) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  refreshProfileLink: () => Promise<void>;
};

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

const STAFF_BLOCK_MESSAGE =
  "This mobile app is for farmers only. Staff accounts must sign in on the AgriGrid Web ERP.";

async function isStaffAccount(userId: string): Promise<boolean> {
  if (!supabase) return false;
  const { data } = await supabase
    .from("organization_members")
    .select("id, role")
    .eq("user_id", userId)
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();
  return Boolean(data);
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  user: null,
  authReady: !shouldRequireAuth,
  authError: null,
  customerId: null,

  setSession: (session) => {
    set({
      session,
      user: session?.user ?? null,
      authError: null,
    });
  },

  initAuth: () => {
    if (!supabase || !shouldRequireAuth) {
      set({ authReady: true });
      return () => {};
    }

    void supabase.auth.getSession().then(({ data }) => {
      get().setSession(data.session ?? null);
      set({ authReady: true });
      if (data.session) {
        void get().refreshProfileLink();
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      get().setSession(session);
      if (session) {
        void get().refreshProfileLink();
      } else {
        set({ customerId: null });
      }
    });

    return () => sub.subscription.unsubscribe();
  },

  signInWithEmail: async (email, password) => {
    if (!supabase) return { ok: false, error: "Supabase not configured" };
    set({ authError: null });
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizeEmail(email),
      password,
    });
    if (error) {
      set({ authError: error.message });
      return { ok: false, error: error.message };
    }
    const userId = data.user?.id;
    if (userId && (await isStaffAccount(userId))) {
      await supabase.auth.signOut();
      set({ session: null, user: null, customerId: null, authError: STAFF_BLOCK_MESSAGE });
      return { ok: false, error: STAFF_BLOCK_MESSAGE };
    }
    await get().refreshProfileLink();
    return { ok: true };
  },

  signUpWithEmail: async (email, password) => {
    if (!supabase) return { ok: false, error: "Supabase not configured" };
    set({ authError: null });
    const { data, error } = await supabase.auth.signUp({
      email: normalizeEmail(email),
      password,
    });
    if (error) {
      set({ authError: error.message });
      return { ok: false, error: error.message };
    }
    if (!data.session) {
      return { ok: true, needsEmailConfirm: true };
    }
    await get().refreshProfileLink();
    return { ok: true };
  },

  signOut: async () => {
    if (supabase) await supabase.auth.signOut();
    set({ session: null, user: null, customerId: null, authError: null });
  },

  refreshProfileLink: async () => {
    if (!supabase) return;
    try {
      const userId = get().user?.id;
      if (userId && (await isStaffAccount(userId))) {
        await supabase.auth.signOut();
        set({ session: null, user: null, customerId: null, authError: STAFF_BLOCK_MESSAGE });
        return;
      }
      const linked = await syncFarmerProfileFromErp();
      set({ customerId: linked.customerId, authError: linked.error ?? null });
    } catch (e) {
      set({
        authError: e instanceof Error ? e.message : "Profile sync failed",
      });
    }
  },
}));
