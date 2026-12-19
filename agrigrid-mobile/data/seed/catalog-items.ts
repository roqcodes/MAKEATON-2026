import type { CatalogItem } from "@/lib/types/catalog";
import { seedIds } from "@/data/seed/ids";

/** Mirrors `agrigrid-erp/supabase/seed.sql` service_catalog_items when live reads are empty. */
export const seedCatalogItems: CatalogItem[] = [
  {
    id: seedIds.catalog.tractorRotavator,
    code: "TRACTOR_ROTAVATOR",
    name: "Tractor + Rotavator",
    summary: "Driver & fuel as per yard policy",
    category: "tractor",
    priceInr: 1000,
    unit: "hour",
    available: true,
    imageUrl:
      "https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=800&q=80",
    details: ["Rates from Dharti Agri Rentals catalogue"],
  },
  {
    id: seedIds.catalog.seedDrill,
    code: "SEED_DRILL",
    name: "Seed Drill",
    summary: "Driver & tractor pairing included",
    category: "seed_drill",
    priceInr: 900,
    unit: "acre",
    available: true,
    imageUrl:
      "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=800&q=80",
    details: ["Rates from Dharti Agri Rentals catalogue"],
  },
  {
    id: seedIds.catalog.combine,
    code: "COMBINE",
    name: "Combine Harvester",
    summary: "Harvest window slots",
    category: "harvester",
    priceInr: 2000,
    unit: "acre",
    available: true,
    imageUrl:
      "https://images.unsplash.com/photo-1500387465864-07762775de25?w=800&q=80",
    details: ["Rates from Dharti Agri Rentals catalogue"],
  },
  {
    id: seedIds.catalog.strawReaper,
    code: "STRAW_REAPER",
    name: "Straw Reaper",
    summary: "Post-harvest residue management",
    category: "harvester",
    priceInr: 1200,
    unit: "acre",
    available: true,
    imageUrl:
      "https://images.unsplash.com/photo-1500387465864-07762775de25?w=800&q=80",
    details: ["Rates from Dharti Agri Rentals catalogue"],
  },
  {
    id: seedIds.catalog.smallTools,
    code: "SMALL_TOOL",
    name: "Small Tools",
    summary: "Sprayers & pumps — yard pickup",
    category: "sprayer",
    priceInr: 300,
    unit: "day",
    available: true,
    imageUrl:
      "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=800&q=80",
    details: ["Rates from Dharti Agri Rentals catalogue"],
  },
];