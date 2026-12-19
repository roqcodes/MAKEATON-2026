import { describe, expect, it } from "vitest";

import { buildHindiBookingConfirmation, previewHindiBookingConfirmation } from "@/lib/domain/messages/hi";
import { bighaToAcres } from "@/lib/validation/common";
import { convertToServiceRequest, createEnquiry } from "@/lib/services/enquiries";
import { upsertFieldWithConversion } from "@/lib/services/customers";
import { resetPhase01DemoState } from "@/lib/dev/phase01-store";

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

  it("creates enquiry → field → service request in demo store", async () => {
    resetPhase01DemoState();
    process.env.NEXT_PUBLIC_AGRIGRID_DEMO_MODE = "true";

    const enquiry = await createEnquiry({
      channel: "missed_call",
      phone: "9826077777",
      notes: "Test missed call",
    });
    expect(enquiry.ok).toBe(true);

    const field = await upsertFieldWithConversion({
      customerId: "c1",
      label: "Test plot",
      bigha: 10,
    });
    expect(field.ok).toBe(true);
    if (field.ok) expect(field.data.areaAcres).toBe(6.25);

    if (!enquiry.ok) throw new Error("enquiry failed");
    const sr = await convertToServiceRequest({
      enquiryId: enquiry.data.id,
      customerId: "c1",
      serviceCatalogItemId: "svc2",
      fieldId: field.ok ? field.data.id : null,
    });
    expect(sr.ok).toBe(true);
  });
});