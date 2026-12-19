import type { ReactNode } from "react";

import { FleetLayoutShell } from "./fleet-layout-shell";

export default function FleetLayout({ children }: { children: ReactNode }) {
  return <FleetLayoutShell>{children}</FleetLayoutShell>;
}