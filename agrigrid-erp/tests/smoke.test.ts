import { describe, expect, it } from "vitest";

import { bighaToAcres } from "@/lib/validation/common";
import { erpNavigation } from "@/config/navigation";

describe("AgriGrid foundation smoke", () => {
  it("converts Indore bigha to acres", () => {
    expect(bighaToAcres(12, 0.625)).toBe(7.5);
  });

  it("defines ERP navigation groups", () => {
    expect(erpNavigation.length).toBeGreaterThan(5);
    const hrefs = erpNavigation.flatMap((g) => g.items.map((i) => i.href));
    expect(hrefs).toContain("/bookings");
    expect(hrefs).toContain("/finance/invoices");
  });
});