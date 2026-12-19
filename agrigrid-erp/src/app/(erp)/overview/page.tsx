import { OverviewDashboardView } from "@/app/(erp)/overview/overview-dashboard";
import { OrgAccessRequired } from "@/app/(erp)/overview/org-access-required";
import { getOverviewDashboard } from "@/lib/services/overview";
import { tryGetOrgContext } from "@/lib/services/org";
import { createClient } from "@/lib/supabase/server";

export default async function OverviewPage() {
  const org = await tryGetOrgContext();
  if (!org) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return <OrgAccessRequired email={user?.email} />;
  }

  const data = await getOverviewDashboard();
  return <OverviewDashboardView orgName={org.name} data={data} />;
}