"use client";

import { FleetProvider } from "@/features/fleet/fleet-store";

export function FleetLayoutShell({ children }: { children: React.ReactNode }) {
  return <FleetProvider>{children}</FleetProvider>;
}