"use server";

import { revalidatePath } from "next/cache";

import {
  listCatalogItems,
  upsertCatalogItem,
  type UpsertCatalogItemInput,
} from "@/lib/services/catalogue";
import { listFarmerGroups, listPricingAgreements } from "@/lib/services/customers";

export async function fetchCatalogueAction() {
  const [catalog, groups, agreements] = await Promise.all([
    listCatalogItems(),
    listFarmerGroups(),
    listPricingAgreements(),
  ]);
  return { catalog, groups, agreements };
}

export async function saveCatalogItemAction(input: UpsertCatalogItemInput) {
  const result = await upsertCatalogItem(input);
  if (result.ok) revalidatePath("/admin/services");
  return result;
}