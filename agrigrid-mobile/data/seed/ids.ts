/**
 * Stable UUIDs — must match `agrigrid-erp/supabase/seed.sql` (mobile farmer demo).
 * Do not change without updating the SQL seed in the same commit.
 */
export const seedIds = {
  organizationId: "a1111111-1111-4111-8111-111111111111",
  customers: {
    rajeshPatidar: "f1000001-0000-4000-8000-000000000001",
    meenaSolanki: "f1000001-0000-4000-8000-000000000002",
    vijayKumar: "f1000001-0000-4000-8000-000000000003",
  },
  catalog: {
    tractorRotavator: "c1000001-0000-4000-8000-000000000001",
    seedDrill: "c1000001-0000-4000-8000-000000000002",
    combine: "c1000001-0000-4000-8000-000000000003",
    strawReaper: "c1000001-0000-4000-8000-000000000004",
    smallTools: "c1000001-0000-4000-8000-000000000005",
  },
  fields: {
    bicholiPlot: "fd100001-0000-4000-8000-000000000001",
    northField: "fd100001-0000-4000-8000-000000000002",
  },
  bookings: {
    rotavatorConfirmed: "b1000001-0000-4000-8000-000000000101",
    strawPending: "b1000001-0000-4000-8000-000000000102",
  },
  invoices: {
    rotavation: "e1000001-0000-4000-8000-000000000001",
    sprayerOverdue: "e1000001-0000-4000-8000-000000000002",
  },
} as const;