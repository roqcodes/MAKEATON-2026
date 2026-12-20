import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

import { shouldRedirectToLogin } from "@/lib/auth/guards";

/** Vercel kills routing middleware at 25s. Auth must fail inside that window. */
const AUTH_TIMEOUT_MS = 4_000;

function withTimeout(input: RequestInfo | URL, init?: RequestInit) {
  const timeout = AbortSignal.timeout(AUTH_TIMEOUT_MS);
  const signal = init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
  return fetch(input, { ...init, signal });
}

function carrySession(from: NextResponse, to: NextResponse) {
  to.cookies.setAll(from.cookies.getAll());
  for (const header of ["cache-control", "expires", "pragma"]) {
    const value = from.headers.get(header);
    if (value) to.headers.set(header, value);
  }
  return to;
}

function isAuthOutage(error: { name?: string; status?: number; message?: string }) {
  const status = error.status ?? 0;
  if (status === 0 || status >= 500) return true;
  const name = error.name ?? "";
  return name === "AuthRetryableFetchError" || name === "TimeoutError" || name === "AbortError";
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    return supabaseResponse;
  }

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options),
        );
      },
    },
    global: { fetch: withTimeout },
  });

  try {
    const { data, error } = await supabase.auth.getClaims();
    if (error && isAuthOutage(error)) {
      return supabaseResponse;
    }

    const hasUser = Boolean(data?.claims?.sub);
    if (
      shouldRedirectToLogin({
        pathname: request.nextUrl.pathname,
        hasUser,
        supabaseConfigured: true,
      })
    ) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.searchParams.set("next", request.nextUrl.pathname);
      return carrySession(supabaseResponse, NextResponse.redirect(loginUrl));
    }
  } catch {
    return supabaseResponse;
  }

  return supabaseResponse;
}
