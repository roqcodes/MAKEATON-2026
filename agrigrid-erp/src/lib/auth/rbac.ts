import type { OrgRole } from "@/lib/auth/guards";
import { erpNavigation, type NavGroup } from "@/config/navigation";

export const ALL_ERP_ROLES: OrgRole[] = [
  "owner",
  "manager",
  "dispatcher",
  "mechanic",
  "accounts",
  "viewer",
];

const OFFICE: OrgRole[] = ["owner", "manager"];
const DISPATCH: OrgRole[] = ["owner", "manager", "dispatcher"];
const FINANCE: OrgRole[] = ["owner", "manager", "accounts"];
const FLEET: OrgRole[] = ["owner", "manager", "dispatcher", "mechanic"];
const DEMAND: OrgRole[] = ["owner", "manager", "dispatcher", "accounts", "viewer"];
const BOOKINGS: OrgRole[] = ["owner", "manager", "dispatcher", "viewer"];
const OPS_PREVIEW: OrgRole[] = ["operator", "owner", "manager", "dispatcher"];

const PEOPLE_READ: OrgRole[] = ["owner", "manager", "dispatcher", "accounts"];

const PATH_RULES: { prefix: string; roles: OrgRole[] }[] = [
  { prefix: "/ops", roles: OPS_PREVIEW },
  { prefix: "/admin/people/new", roles: OFFICE },
  { prefix: "/admin/people", roles: PEOPLE_READ },
  { prefix: "/admin/payroll", roles: [...FINANCE, ...OFFICE] },
  { prefix: "/admin", roles: OFFICE },
  { prefix: "/analytics", roles: OFFICE },
  { prefix: "/finance", roles: FINANCE },
  { prefix: "/fleet", roles: FLEET },
  { prefix: "/work-orders", roles: DISPATCH },
  { prefix: "/active-jobs", roles: DISPATCH },
  { prefix: "/schedule", roles: DISPATCH },
  { prefix: "/control-tower", roles: DISPATCH },
  { prefix: "/operators", roles: PEOPLE_READ },
  { prefix: "/bookings", roles: BOOKINGS },
  { prefix: "/enquiries", roles: DISPATCH },
  { prefix: "/customers", roles: DEMAND },
  { prefix: "/fields", roles: BOOKINGS },
  { prefix: "/villages", roles: DISPATCH },
  { prefix: "/overview", roles: ALL_ERP_ROLES },
];

export const ROLE_HOME: Record<OrgRole, string> = {
  owner: "/overview",
  manager: "/overview",
  dispatcher: "/schedule",
  mechanic: "/fleet/maintenance",
  operator: "/ops",
  accounts: "/finance/invoices",
  viewer: "/overview",
};

export function usesOperatorApp(role: OrgRole): boolean {
  return role === "operator";
}

export function homeForRole(role: OrgRole): string {
  return ROLE_HOME[role];
}

export function canAccessPath(role: OrgRole, pathname: string): boolean {
  if (pathname.startsWith("/ops")) {
    return OPS_PREVIEW.includes(role);
  }
  if (role === "operator") return false;

  const match = PATH_RULES.filter(
    (rule) => pathname === rule.prefix || pathname.startsWith(`${rule.prefix}/`),
  ).sort((a, b) => b.prefix.length - a.prefix.length)[0];

  if (!match) return OFFICE.includes(role);
  return match.roles.includes(role);
}

export function navigationForRole(role: OrgRole): NavGroup[] {
  if (role === "operator") return [];
  return erpNavigation
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => canAccessPath(role, item.href)),
    }))
    .filter((group) => group.items.length > 0);
}
