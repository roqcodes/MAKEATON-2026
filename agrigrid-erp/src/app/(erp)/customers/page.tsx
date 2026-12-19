import { CustomersPage } from "@/features/customers/customers-page";
import { fetchCustomersAction } from "@/features/customers/actions";
import { listVillages } from "@/lib/services/customers";
import { getOrgContext } from "@/lib/services/org";

export default async function CustomersRoute() {
  const [initialCustomers, villages, org] = await Promise.all([
    fetchCustomersAction(),
    listVillages(),
    getOrgContext(),
  ]);

  return <CustomersPage initialCustomers={initialCustomers} villages={villages} org={org} />;
}