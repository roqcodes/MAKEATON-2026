import { getPhase01DemoState } from "@/lib/dev/phase01-store";
import { DHARTI_ORG_ID, DEFAULT_BIGHA_FACTOR, isDemoMode } from "@/lib/data/runtime";
import { createClient } from "@/lib/supabase/server";

export type OrgContext = {
  organizationId: string;
  name: string;
  bighaToAcreFactor: number;
  bighaDistrictLabel: string | null;
};

export async function getOrgContext(): Promise<OrgContext> {
  if (isDemoMode()) {
    const state = getPhase01DemoState();
    return {
      organizationId: DHARTI_ORG_ID,
      name: "Dharti Agri Rentals",
      bighaToAcreFactor: state.bighaToAcreFactor,
      bighaDistrictLabel: "Indore (MP)",
    };
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("organizations")
    .select("id, name, bigha_to_acre_factor, bigha_district_label")
    .limit(1)
  .maybeSingle();

  if (data) {
    const row = data as {
      id: string;
      name: string;
      bigha_to_acre_factor: number | null;
      bigha_district_label: string | null;
    };
    return {
      organizationId: row.id,
      name: row.name,
      bighaToAcreFactor: Number(row.bigha_to_acre_factor ?? DEFAULT_BIGHA_FACTOR),
      bighaDistrictLabel: row.bigha_district_label,
    };
  }

  return {
    organizationId: DHARTI_ORG_ID,
    name: "Dharti Agri Rentals",
    bighaToAcreFactor: DEFAULT_BIGHA_FACTOR,
    bighaDistrictLabel: "Indore (MP)",
  };
}