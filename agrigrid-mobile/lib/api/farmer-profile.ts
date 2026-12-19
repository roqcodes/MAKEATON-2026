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
};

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
    .select("id, display_name, phone, language_preference, village_id")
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
        .select("id, display_name, phone, language_preference, village_id")
        .eq("id", claimedId)
        .maybeSingle();
      customer = row as CustomerRow | null;
    }
  }

  if (!customer) {
    return {
      customerId: null,
      error: "No ERP farmer profile linked to this email. Ask yard staff to add you as a customer.",
    };
  }

  let villageName = "";
  if (customer.village_id) {
    const { data: village } = await supabase
      .from("villages")
      .select("name")
      .eq("id", customer.village_id)
      .maybeSingle();
    villageName = village?.name ?? "";
  }

  const pref = customer.language_preference;
  const lang = pref === "en" || pref === "hi" || pref === "ml" ? pref : "hi";
  useAppStore.getState().setLanguage(lang);
  useAppStore.getState().setProfile({
    name: customer.display_name,
    phone: customer.phone ?? user.email ?? "",
    village: villageName || "—",
  });

  if (!useAppStore.getState().onboardingCompleted) {
    useAppStore.getState().completeOnboarding();
  }

  await syncFarmFieldsFromErp(customer.id);

  return { customerId: customer.id };
}
