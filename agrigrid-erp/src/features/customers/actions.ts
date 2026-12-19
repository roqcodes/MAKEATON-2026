"use server";

import { revalidatePath } from "next/cache";

import {
  listCustomers,
  listFields,
  listFarmerGroups,
  listPricingAgreements,
  listVillages,
  matchCustomerByPhone,
  upsertCustomer,
  upsertFieldWithConversion,
  type CustomerListFilters,
  type UpsertCustomerInput,
  type UpsertFieldInput,
} from "@/lib/services/customers";
import { getOrgContext } from "@/lib/services/org";

export async function fetchCustomersAction(filters: CustomerListFilters = {}) {
  return listCustomers(filters);
}

export async function fetchCustomerDetailAction(customerId: string) {
  const [customer, fields, enquiriesModule] = await Promise.all([
    listCustomers().then((rows) => rows.find((c) => c.id === customerId) ?? null),
    listFields({ customerId }),
    import("@/lib/services/enquiries").then((m) =>
      m.listEnquiries().then((e) => e.filter((x) => x.customerId === customerId).slice(0, 5)),
    ),
  ]);
  const villages = await listVillages();
  const groups = await listFarmerGroups();
  const agreements = await listPricingAgreements();
  const org = await getOrgContext();
  return { customer, fields, enquiries: enquiriesModule, villages, groups, agreements, org };
}

export async function saveCustomerAction(input: UpsertCustomerInput) {
  const result = await upsertCustomer(input);
  if (result.ok) {
    revalidatePath("/customers");
    revalidatePath("/enquiries");
  }
  return result;
}

export async function saveFieldAction(input: UpsertFieldInput) {
  const result = await upsertFieldWithConversion(input);
  if (result.ok) {
    revalidatePath("/fields");
    revalidatePath("/customers");
  }
  return result;
}

export async function matchPhoneAction(phone: string) {
  return matchCustomerByPhone(phone);
}

export async function fetchVillagesGroupsAction() {
  const [villages, groups, agreements, org] = await Promise.all([
    listVillages(),
    listFarmerGroups(),
    listPricingAgreements(),
    getOrgContext(),
  ]);
  const customers = await listCustomers();
  return { villages, groups, agreements, customers, org };
}

export async function fetchFieldsPageAction(filters: { customerId?: string; villageId?: string } = {}) {
  const [fields, customers, villages, org] = await Promise.all([
    listFields(filters),
    listCustomers(),
    listVillages(),
    getOrgContext(),
  ]);
  return { fields, customers, villages, org };
}