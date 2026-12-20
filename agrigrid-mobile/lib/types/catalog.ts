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
  kind?: "tractor" | "harvester" | "implement" | "tool";
  name: string;
  summary: string;
  category: Exclude<EquipmentCategory, "all">;
  priceInr: number;
  depositInr?: number;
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
    { key: "sprayer", labelEn: "Tools & Sprayers", labelHi: "उपकरण" },
  ];

export function formatUnit(unit: PricingUnit, lang: "en" | "hi" | "ml") {
  if (unit === "hour") return lang === "hi" ? "/ घंटा" : lang === "ml" ? "/ മണിക്കൂർ" : "/ hr";
  if (unit === "acre") return lang === "hi" ? "/ एकड़" : lang === "ml" ? "/ ഏക്കർ" : "/ acre";
  return lang === "hi" ? "/ दिन" : lang === "ml" ? "/ ദിവസം" : "/ day";
}