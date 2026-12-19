import { ServicesAdminPage } from "@/features/catalogue/services-admin-page";
import { fetchCatalogueAction } from "@/features/catalogue/actions";

export default async function AdminServicesRoute() {
  const data = await fetchCatalogueAction();
  return (
    <ServicesAdminPage
      catalog={data.catalog}
      groups={data.groups}
      agreements={data.agreements}
    />
  );
}