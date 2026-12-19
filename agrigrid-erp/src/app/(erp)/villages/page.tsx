import { VillagesPage } from "@/features/villages/villages-page";
import { fetchVillagesGroupsAction } from "@/features/customers/actions";
import { listCatalogItems } from "@/lib/services/catalogue";

export default async function VillagesRoute() {
  const data = await fetchVillagesGroupsAction();
  const catalog = await listCatalogItems();
  const catalogNames = Object.fromEntries(catalog.map((c) => [c.id, c.name]));

  return (
    <VillagesPage
      villages={data.villages}
      groups={data.groups}
      agreements={data.agreements}
      customers={data.customers}
      catalogNames={catalogNames}
      org={data.org}
    />
  );
}