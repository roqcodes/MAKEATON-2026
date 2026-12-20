import { describe, expect, it } from "vitest";

import { hasRole, shouldRedirectToLogin } from "@/lib/auth/guards";
import { canAccessPath, homeForRole, navigationForRole, usesOperatorApp } from "@/lib/auth/rbac";
import {
  createWebhookEnquiry,
  processMobileJobCompletion,
} from "@/lib/server/integration-store";

describe("Phase 07 — Integration & QA", () => {
  it("redirects unauthenticated users away from ERP routes when Supabase is configured", () => {
    expect(
      shouldRedirectToLogin({
        pathname: "/bookings",
        hasUser: false,
        supabaseConfigured: true,
      }),
    ).toBe(true);

    expect(
      shouldRedirectToLogin({
        pathname: "/login",
        hasUser: false,
        supabaseConfigured: true,
      }),
    ).toBe(false);
  });

  it("enforces role checks for sensitive finance/dispatch actions", () => {
    expect(hasRole("accounts", ["owner", "accounts"])).toBe(true);
    expect(hasRole("viewer", ["owner", "accounts"])).toBe(false);
    expect(hasRole("mechanic", ["mechanic", "owner"])).toBe(true);
  });

  it("sends operators to the field app and keeps them out of ERP", () => {
    expect(usesOperatorApp("operator")).toBe(true);
    expect(homeForRole("operator")).toBe("/ops");
    expect(canAccessPath("operator", "/overview")).toBe(false);
    expect(canAccessPath("operator", "/ops")).toBe(true);
    expect(canAccessPath("operator", "/ops/jobs")).toBe(true);
    expect(canAccessPath("accounts", "/ops")).toBe(false);
    expect(canAccessPath("accounts", "/finance/invoices")).toBe(true);
    expect(canAccessPath("mechanic", "/admin/people")).toBe(false);
    expect(canAccessPath("dispatcher", "/schedule")).toBe(true);
    expect(canAccessPath("dispatcher", "/admin/people")).toBe(true);
    expect(canAccessPath("dispatcher", "/admin/people/new")).toBe(false);
    expect(navigationForRole("operator")).toEqual([]);
    expect(navigationForRole("mechanic").some((g) => g.items.some((i) => i.href.startsWith("/fleet")))).toBe(true);
  });

  it("handles mobile completion idempotency (duplicate POST returns original result)", () => {
    const key = `idem-test-${Date.now()}`;
    const first = processMobileJobCompletion({
      workOrderId: "WO-1044",
      idempotencyKey: key,
      acresCompleted: 6,
      meterReadingEnd: 4206.5,
      fuelLiters: 22,
    });
    expect(first.duplicate).toBe(false);
    expect(first.status).toBe("completed");

    const second = processMobileJobCompletion({
      workOrderId: "WO-1044",
      idempotencyKey: key,
      acresCompleted: 99,
      meterReadingEnd: 9999,
    });
    expect(second.duplicate).toBe(true);
    expect(second.acresCompleted).toBe(6);
    expect(second.meterReadingEnd).toBe(4206.5);
  });

  it("creates missed-call and whatsapp enquiries via webhook store", () => {
    const missed = createWebhookEnquiry({
      channel: "missed_call",
      phone: "9826099999",
    });
    expect(missed.channel).toBe("missed_call");
    expect(missed.status).toBe("open");

    const wa = createWebhookEnquiry({
      channel: "whatsapp",
      phone: "9826088888",
      body: "Kal seed drill chahiye Bilawali mein",
    });
    expect(wa.channel).toBe("whatsapp");
    expect(wa.body).toContain("seed drill");
  });
});
