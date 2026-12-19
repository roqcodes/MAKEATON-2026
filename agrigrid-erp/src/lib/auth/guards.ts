import type { NextRequest } from "next/server";

export type OrgRole =
  | "owner"
  | "manager"
  | "dispatcher"
  | "mechanic"
  | "operator"
  | "accounts"
  | "viewer";

const PUBLIC_PATHS = ["/login", "/register", "/api/integrations/", "/dev/"];

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some((prefix) => pathname === prefix || pathname.startsWith(prefix));
}

export function shouldRedirectToLogin(input: {
  pathname: string;
  hasUser: boolean;
  supabaseConfigured: boolean;
}): boolean {
  if (!input.supabaseConfigured) return false;
  if (input.hasUser) return false;
  if (isPublicPath(input.pathname)) return false;
  if (input.pathname.startsWith("/api/")) return false;
  return true;
}

export function hasRole(role: OrgRole, allowed: OrgRole[]): boolean {
  return allowed.includes(role);
}

export function verifyIntegrationKey(request: NextRequest | Request): boolean {
  const configured = process.env.AGRIGRID_INTEGRATION_KEY;
  const headerKey = request.headers.get("X-AgriGrid-Integration-Key");
  if (!configured) return false;
  return Boolean(headerKey && headerKey === configured);
}