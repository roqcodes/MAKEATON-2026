import type { Session, User } from "@supabase/supabase-js";
import { create } from "zustand";
import { shouldRequireAuth } from "@/constants/app-config";
import { syncFarmerProfileFromErp } from "@/lib/api/farmer-profile";
import { fetchOperatorIdentity, type OperatorIdentity } from "@/lib/api/operator-jobs";
import { supabase } from "@/lib/supabase";

export type MobileUserRole = "farmer" | "operator";

type AuthResult = {
  ok: boolean;
  error?: string;
  needsEmailConfirm?: boolean;
  role?: MobileUserRole;
};

type AuthState = {
  session: Session | null;
  user: User | null;
  authReady: boolean;
  authError: string | null;
  role: MobileUserRole;
  customerId: string | null;
  operatorProfile: OperatorIdentity | null;
  setSession: (session: Session | null) => void;
  initAuth: () => () => void;
  signInWithEmail: (email: string, password: string) => Promise<AuthResult>;
  signUpWithEmail: (email: string, password: string) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  refreshProfileLink: () => Promise<MobileUserRole>;
};

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  user: null,
  authReady: !shouldRequireAuth,
  authError: null,
  role: "farmer",
  customerId: null,
  operatorProfile: null,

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

    void supabase.auth.getSession().then(async ({ data }) => {
      get().setSession(data.session ?? null);
      if (data.session) {
        await get().refreshProfileLink();
      }
      set({ authReady: true });
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      get().setSession(session);
      if (session) {
        void get().refreshProfileLink();
      } else {
        set({ role: "farmer", customerId: null, operatorProfile: null });
      }
    });

    return () => sub.subscription.unsubscribe();
  },

  signInWithEmail: async (email, password) => {
    if (!supabase) return { ok: false, error: "Supabase not configured" };
    set({ authError: null });
    const { error } = await supabase.auth.signInWithPassword({
      email: normalizeEmail(email),
      password,
    });
    if (error) {
      set({ authError: error.message });
      return { ok: false, error: error.message };
    }
    const role = await get().refreshProfileLink();
    return { ok: true, role };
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
    const role = await get().refreshProfileLink();
    return { ok: true, role };
  },

  signOut: async () => {
    if (supabase) await supabase.auth.signOut();
    set({
      session: null,
      user: null,
      role: "farmer",
      customerId: null,
      operatorProfile: null,
      authError: null,
    });
  },

  refreshProfileLink: async () => {
    if (!supabase) return "farmer";
    try {
      // Check staff operator membership FIRST so operators never get created as fake farmer rows.
      const op = await fetchOperatorIdentity();
      if (op) {
        set({
          role: "operator",
          operatorProfile: op,
          customerId: null,
          authError: null,
        });
        return "operator";
      }

      const linked = await syncFarmerProfileFromErp();
      set({
        role: "farmer",
        operatorProfile: null,
        customerId: linked.customerId,
        authError: linked.error ?? null,
      });
      return "farmer";
    } catch (e) {
      set({
        authError: e instanceof Error ? e.message : "Profile sync failed",
      });
      return get().role;
    }
  },
}));
