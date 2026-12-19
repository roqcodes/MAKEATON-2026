"use client";

import { FleetSubnav } from "@/components/layout/fleet-subnav";
import { FleetProvider } from "@/features/fleet/fleet-store";

export function FleetLayoutShell({ children }: { children: React.ReactNode }) {
  return (
    <FleetProvider>
      <FleetSubnav />
      {children}
    </FleetProvider>
  );
}