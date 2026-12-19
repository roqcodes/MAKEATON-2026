import type { ReactNode } from "react";

import { ErpLayoutShell } from "./erp-layout-shell";

export default function ErpLayout({ children }: { children: ReactNode }) {
  return <ErpLayoutShell>{children}</ErpLayoutShell>;
}