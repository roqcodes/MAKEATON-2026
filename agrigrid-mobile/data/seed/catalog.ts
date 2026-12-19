/** Offline mirror of ERP `service_catalog_items` — see `agrigrid-erp/supabase/seed.sql`. */

import { seedIds } from "./ids";

export type EquipmentCategory =
  | "all"
  | "tractor"
  | "seed_drill"
  | "harvester"
  | "sprayer";

export type PricingUnit = "hour" | "acre" | "day";

export type CatalogItem = {
  id: string;
  code: string;
  name: string;
  summary: string;
  category: Exclude<EquipmentCategory, "all">;
  priceInr: number;
  unit: PricingUnit;
  available: boolean;
  imageUrl: string;
  acreEstimateInr?: number;
  details: string[];
};

export const catalogCategories: { key: EquipmentCategory; labelEn: string; labelHi: string }[] =
  [
    { key: "all", labelEn: "All", labelHi: "सभी" },
    { key: "tractor", labelEn: "Tractor", labelHi: "ट्रैक्टर" },
    { key: "seed_drill", labelEn: "Seed Drill", labelHi: "सीड ड्रिल" },
    { key: "harvester", labelEn: "Harvester", labelHi: "हार्वेस्टर" },
    { key: "sprayer", labelEn: "Sprayer", labelHi: "स्प्रेयर" },
  ];

const img = {
  tractor: "https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=800&q=80",
  seed_drill: "https://images.unsplash.com/photo-1574943329822-c94b9d563d75?w=800&q=80",
  harvester: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800&q=80",
  sprayer: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=800&q=80",
};

export const seedCatalog: CatalogItem[] = [
  {
    id: seedIds.catalog.tractorRotavator,
    code: "TRACTOR_ROTAVATOR",
    name: "Tractor + Rotavator",
    summary: "Soil preparation · Driver & tractor included",
    category: "tractor",
    priceInr: 1000,
    unit: "hour",
    available: true,
    imageUrl: img.tractor,
    acreEstimateInr: 1350,
    details: [
      "Dharti Agri Rentals yard dispatch · Indore district",
      "Rates per ERP service catalogue (₹1000/hr)",
    ],
  },
  {
    id: seedIds.catalog.seedDrill,
    code: "SEED_DRILL",
    name: "Seed Drill",
    summary: "Sowing soybean & wheat · Driver included",
    category: "seed_drill",
    priceInr: 900,
    unit: "acre",
    available: true,
    imageUrl: img.seed_drill,
    details: ["Zero-till compatible implements from fleet pool"],
  },
  {
    id: seedIds.catalog.combine,
    code: "COMBINE",
    name: "Combine Harvester",
    summary: "Harvest soybean & wheat · Crew included",
    category: "harvester",
    priceInr: 2000,
    unit: "acre",
    available: false,
    imageUrl: img.harvester,
    details: ["Combine C-01/C-02 — book early in peak season"],
  },
  {
    id: seedIds.catalog.strawReaper,
    code: "STRAW_REAPER",
    name: "Straw Reaper",
    summary: "Straw cutting after harvest",
    category: "harvester",
    priceInr: 1200,
    unit: "acre",
    available: true,
    imageUrl: img.harvester,
    details: ["SR-01 / SR-02 available per fleet status"],
  },
  {
    id: seedIds.catalog.smallTools,
    code: "SMALL_TOOL",
    name: "Small Tools",
    summary: "Sprayers & pumps · Daily hire",
    category: "sprayer",
    priceInr: 300,
    unit: "day",
    available: true,
    imageUrl: img.sprayer,
    details: ["Battery sprayer, HTP sprayer, pumps — deposit at yard"],
  },
];

export function getCatalogItem(id: string) {
  return seedCatalog.find((c) => c.id === id);
}

export function getCatalogItemByCode(code: string) {
  return seedCatalog.find((c) => c.code === code);
}

export function formatUnit(unit: PricingUnit, lang: "en" | "hi" | "ml") {
  if (unit === "hour") return lang === "hi" ? "/ घंटा" : lang === "ml" ? "/ മണിക്കൂർ" : "/ hr";
  if (unit === "acre") return lang === "hi" ? "/ एकड़" : lang === "ml" ? "/ ഏക്കർ" : "/ acre";
  return lang === "hi" ? "/ दिन" : lang === "ml" ? "/ ദിവസം" : "/ day";
}