"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";

import { useStaffSession } from "@/features/session/session-context";
import { canAccessPath, homeForRole } from "@/lib/auth/rbac";

export function PathGuard({ children }: { children: React.ReactNode }) {
  const session = useStaffSession();
  const pathname = usePathname();
  const router = useRouter();

  React.useEffect(() => {
    if (!session) return;
    if (!canAccessPath(session.role, pathname)) {
      router.replace(homeForRole(session.role));
    }
  }, [pathname, router, session]);

  return <>{children}</>;
}
