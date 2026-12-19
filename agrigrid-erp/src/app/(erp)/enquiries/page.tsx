import { EnquiriesPage } from "@/features/enquiries/enquiries-page";
import { fetchEnquiriesAction } from "@/features/enquiries/actions";

export default async function EnquiriesRoute() {
  const data = await fetchEnquiriesAction();
  return (
    <EnquiriesPage
      enquiries={data.enquiries}
      customers={data.customers}
      villages={data.villages}
      catalog={data.catalog}
    />
  );
}