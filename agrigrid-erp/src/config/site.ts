export const siteConfig = {
  name: "AgriGrid",
  description:
    "Intelligent agricultural equipment rental and operations management for Dharti Agri Rentals and similar businesses.",
  defaultOrg: {
    name: "Dharti Agri Rentals",
    slug: "dharti-agri",
    timezone: "Asia/Kolkata",
    currency: "INR",
    locale: "en-IN",
    bighaToAcreFactor: 0.625,
    bighaDistrictLabel: "Indore (MP)",
  },
  demoModeEnvKey: "NEXT_PUBLIC_AGRIGRID_DEMO_MODE",
} as const;