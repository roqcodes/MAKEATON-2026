"use client";

import * as React from "react";

import type { StaffSession } from "@/lib/auth/session";

const SessionContext = React.createContext<StaffSession | null>(null);

export function SessionProvider({
  session,
  children,
}: {
  session: StaffSession | null;
  children: React.ReactNode;
}) {
  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}

export function useStaffSession(): StaffSession | null {
  return React.useContext(SessionContext);
}
