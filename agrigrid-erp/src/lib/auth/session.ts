import type { OrgRole } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";

export type StaffSession = {
  userId: string;
  email: string | null;
  role: OrgRole;
  organizationId: string;
  organizationName: string;
  memberId: string;
  operatorId: string | null;
  employeeId: string | null;
  displayName: string;
  phone: string | null;
};

const ROLES: OrgRole[] = [
  "owner",
  "manager",
  "dispatcher",
  "mechanic",
  "operator",
  "accounts",
  "viewer",
];

function asRole(value: unknown): OrgRole {
  const role = String(value ?? "");
  return ROLES.includes(role as OrgRole) ? (role as OrgRole) : "viewer";
}

export async function getStaffSession(): Promise<StaffSession | null> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return null;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: membership } = await supabase
    .from("organization_members")
    .select("id, organization_id, role, organizations(name)")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();

  if (!membership?.organization_id) return null;

  const org = Array.isArray(membership.organizations)
    ? membership.organizations[0]
    : membership.organizations;
  const role = asRole(membership.role);

  const { data: employee } = await supabase
    .from("employees")
    .select("id, operator_id, full_name, phone")
    .eq("organization_member_id", membership.id)
    .maybeSingle();

  const displayName =
    (employee as { full_name?: string } | null)?.full_name ||
    (user.user_metadata?.full_name as string | undefined) ||
    user.email?.split("@")[0] ||
    "Operator";

  return {
    userId: user.id,
    email: user.email ?? null,
    role,
    organizationId: String(membership.organization_id),
    organizationName: (org as { name?: string } | null)?.name ?? "Organization",
    memberId: String(membership.id),
    operatorId: (employee as { operator_id?: string | null } | null)?.operator_id ?? null,
    employeeId: (employee as { id?: string } | null)?.id ?? null,
    displayName,
    phone: (employee as { phone?: string | null } | null)?.phone ?? null,
  };
}
