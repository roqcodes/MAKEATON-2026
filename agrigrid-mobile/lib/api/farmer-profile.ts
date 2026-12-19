import { organizationId } from "@/constants/app-config";
import { syncFarmFieldsFromErp } from "@/lib/api/fields-live";
import { useAppStore } from "@/stores/useAppStore";
import { humanizeSupabaseError } from "@/lib/api/errors";
import { supabase } from "@/lib/supabase";

type CustomerRow = {
  id: string;
  display_name: string;
  phone: string | null;
  language_preference: string | null;
  village_id: string | null;
  address_line1: string | null;
  state_iso: string | null;
  state_name: string | null;
  city_name: string | null;
};

const customerColumns =
  "id, display_name, phone, language_preference, village_id, address_line1, state_iso, state_name, city_name";

export async function syncFarmerProfileFromErp(): Promise<{
  customerId: string | null;
  error?: string;
}> {
  if (!supabase) return { customerId: null };

  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) return { customerId: null };

  let customer: CustomerRow | null = null;

  const { data: byLink } = await supabase
    .from("customers")
    .select(customerColumns)
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (byLink) {
    customer = byLink as CustomerRow;
  } else if (user.email) {
    const { data: claimedId, error: claimErr } = await supabase.rpc(
      "claim_farmer_profile_by_email",
      { p_email: user.email },
    );
    if (claimErr) {
      return { customerId: null, error: humanizeSupabaseError(claimErr.message) };
    }
    if (claimedId) {
      const { data: row } = await supabase
        .from("customers")
        .select(customerColumns)
        .eq("id", claimedId)
        .maybeSingle();
      customer = row as CustomerRow | null;
    }
  }

  if (!customer) {
    const profile = useAppStore.getState().profile;
    const { data: createdId, error: ensureErr } = await supabase.rpc("ensure_my_farmer_customer", {
      p_display_name: profile?.name ?? "",
      p_phone: profile?.phone ?? "",
      p_organization_id: organizationId,
    });
    if (ensureErr) {
      return { customerId: null, error: humanizeSupabaseError(ensureErr.message) };
    }
    if (!createdId) return { customerId: null };
    const { data: row } = await supabase
      .from("customers")
      .select(customerColumns)
      .eq("id", createdId)
      .maybeSingle();
    customer = (row as CustomerRow | null) ?? null;
    if (!customer) {
      return { customerId: createdId as string };
    }
  }

  let line1 = customer.address_line1 ?? "";
  if (!line1 && customer.village_id) {
    const { data: village } = await supabase
      .from("villages")
      .select("name")
      .eq("id", customer.village_id)
      .maybeSingle();
    line1 = village?.name ?? "";
  }

  const pref = customer.language_preference;
  const lang = pref === "en" || pref === "hi" || pref === "ml" ? pref : "hi";
  const local = useAppStore.getState();
  if (local.languageChosen) {
    useAppStore.getState().setLanguage(lang);
  }
  useAppStore.getState().setProfile({
    name: customer.display_name,
    phone: customer.phone ?? user.email ?? "",
    address: {
      line1,
      stateIso: customer.state_iso ?? "",
      stateName: customer.state_name ?? "",
      cityName: customer.city_name ?? "",
    },
  });

  if (customer.address_line1 && customer.city_name && !local.onboardingCompleted) {
    useAppStore.getState().completeOnboarding();
  }

  await syncFarmFieldsFromErp(customer.id);

  return { customerId: customer.id };
}

export async function saveFarmerProfileToErp(profile: {
  name: string;
  phone: string;
  address: {
    line1: string;
    stateIso: string;
    stateName: string;
    cityName: string;
  };
}): Promise<{ customerId?: string; error?: string }> {
  if (!supabase) return { error: "Supabase is not configured" };
  const language = useAppStore.getState().language;
  const { organizationId } = await import("@/constants/app-config");
  const { data, error } = await supabase.rpc("upsert_my_farmer_profile", {
    p_display_name: profile.name,
    p_phone: profile.phone,
    p_address_line1: profile.address.line1,
    p_state_iso: profile.address.stateIso,
    p_state_name: profile.address.stateName,
    p_city_name: profile.address.cityName,
    p_language: language,
    p_organization_id: organizationId,
  });
  if (error) return { error: humanizeSupabaseError(error.message) };
  return { customerId: data as string };
}
