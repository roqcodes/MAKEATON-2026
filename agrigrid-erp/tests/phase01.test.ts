import { describe, expect, it } from "vitest";

import { buildHindiBookingConfirmation, previewHindiBookingConfirmation } from "@/lib/domain/messages/hi";
import { bighaToAcres } from "@/lib/validation/common";

describe("Phase 01 domain", () => {
  it("converts bigha to acres with org factor", () => {
    expect(bighaToAcres(12, 0.625)).toBe(7.5);
  });

  it("interpolates Hindi booking confirmation template", () => {
    const text = buildHindiBookingConfirmation({
      farmerName: "Rajesh",
      serviceName: "Seed Drill",
      villageName: "Bilawali",
      acres: 7.5,
      preferredDate: "22 Dec 2026",
      bookingNo: "DH-1",
      yardPhone: "9826010000",
    });
    expect(text).toContain("Rajesh");
    expect(text).toContain("7.50");
    expect(text).toContain("Seed Drill");
    expect(previewHindiBookingConfirmation({}).length).toBeGreaterThan(20);
  });
});