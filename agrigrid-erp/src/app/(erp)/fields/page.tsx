import { FieldsPage } from "@/features/fields/fields-page";
import { fetchFieldsPageAction } from "@/features/customers/actions";

export default async function FieldsRoute() {
  const data = await fetchFieldsPageAction();
  return (
    <FieldsPage
      fields={data.fields}
      customers={data.customers}
      villages={data.villages}
      org={data.org}
    />
  );
}