import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";

export type VerifiedClaims = {
  sub: string;
  email?: string;
  user_metadata?: { full_name?: string };
};

export type AuthState =
  | { status: "anonymous" }
  | { status: "ok"; claims: VerifiedClaims }
  | { status: "unavailable"; message: string };

const AUTH_TIMEOUT_MS = 8_000;

function withTimeout(input: RequestInfo | URL, init?: RequestInit) {
  const timeout = AbortSignal.timeout(AUTH_TIMEOUT_MS);
  const signal = init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
  return fetch(input, { ...init, signal });
}

function isAuthOutage(error: { name?: string; status?: number }) {
  const status = error.status ?? 0;
  if (status === 0 || status >= 500) return true;
  const name = error.name ?? "";
  return name === "AuthRetryableFetchError" || name === "TimeoutError" || name === "AbortError";
}

/** One verified identity per request. Does not call Auth again from the layout and the page. */
export const getAuthState = cache(async (): Promise<AuthState> => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return { status: "anonymous" };

  const cookieStore = await cookies();
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll() {
        // Cookie refresh is done in middleware.
      },
    },
    global: { fetch: withTimeout },
  });

  try {
    const { data, error } = await supabase.auth.getClaims();
    if (error) {
      if (isAuthOutage(error)) {
        return { status: "unavailable", message: "Sign-in check timed out. Refresh the page." };
      }
      return { status: "anonymous" };
    }
    const sub = data?.claims?.sub;
    if (!sub) return { status: "anonymous" };
    const claims = data.claims as VerifiedClaims;
    return { status: "ok", claims: { ...claims, sub: String(sub) } };
  } catch {
    return { status: "unavailable", message: "Sign-in check timed out. Refresh the page." };
  }
});
