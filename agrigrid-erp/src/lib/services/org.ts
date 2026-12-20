import { getAuthState } from "@/lib/auth/verified-claims";
import { DEFAULT_BIGHA_FACTOR } from "@/lib/data/runtime";
import { createClient } from "@/lib/supabase/server";

export type OrgContext = {
  organizationId: string;
  name: string;
  bighaToAcreFactor: number;
  bighaDistrictLabel: string | null;
};

const ORG_SETUP_MESSAGE =
  "No organization found. Create an organization and add your user as a member before using the ERP.";

export async function getOrgContext(): Promise<OrgContext> {
  const org = await tryGetOrgContext();
  if (org) return org;
  throw new Error(ORG_SETUP_MESSAGE);
}

export async function tryGetOrgContext(): Promise<OrgContext | null> {
  const auth = await getAuthState();
  if (auth.status === "unavailable") {
    throw new Error(auth.message);
  }
  if (auth.status !== "ok") return null;

  const supabase = await createClient();
  const { data: membership } = await supabase
    .from("organization_members")
    .select("organization_id")
    .eq("user_id", auth.claims.sub)
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();

  if (!membership?.organization_id) return null;

  const { data: row } = await supabase
    .from("organizations")
    .select("id, name, bigha_to_acre_factor, bigha_district_label")
    .eq("id", membership.organization_id)
    .maybeSingle();

  if (!row) return null;

  return {
    organizationId: row.id,
    name: row.name,
    bighaToAcreFactor: Number(row.bigha_to_acre_factor ?? DEFAULT_BIGHA_FACTOR),
    bighaDistrictLabel: row.bigha_district_label,
  };
}