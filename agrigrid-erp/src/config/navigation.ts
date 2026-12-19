import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Bot,
  Boxes,
  CalendarDays,
  ClipboardList,
  CreditCard,
  Factory,
  FileText,
  Fuel,
  Gauge,
  Hammer,
  HandCoins,
  IdCard,
  Layers,
  MapPin,
  MessageSquare,
  Package,
  Settings,
  Shield,
  Tractor,
  Users,
  Wrench,
} from "lucide-react";

export type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
  badge?: "planned" | "beta";
  disabled?: boolean;
};

export type NavGroup = {
  label: string;
  icon: LucideIcon;
  items: NavItem[];
};

export const erpNavigation: NavGroup[] = [
  {
    label: "Overview",
    icon: Gauge,
    items: [{ title: "Operations overview", href: "/overview", icon: Gauge }],
  },
  {
    label: "Customers & demand",
    icon: Users,
    items: [
      { title: "Farmers & customers", href: "/customers", icon: Users },
      { title: "Fields", href: "/fields", icon: Layers },
      { title: "Villages & groups", href: "/villages", icon: MapPin },
      { title: "Enquiries", href: "/enquiries", icon: MessageSquare },
      { title: "Bookings", href: "/bookings", icon: CalendarDays },
    ],
  },
  {
    label: "Operations",
    icon: ClipboardList,
    items: [
      { title: "Schedule & dispatch", href: "/schedule", icon: CalendarDays },
      { title: "Work orders", href: "/work-orders", icon: ClipboardList },
      { title: "Operators", href: "/operators", icon: Users },
      { title: "Active jobs", href: "/active-jobs", icon: Tractor },
    ],
  },
  {
    label: "Fleet & assets",
    icon: Tractor,
    items: [
      { title: "Machinery & implements", href: "/fleet/machinery", icon: Tractor },
      { title: "Small tools", href: "/fleet/tools", icon: Hammer },
      { title: "Tool rentals", href: "/fleet/tool-rentals", icon: Package },
      { title: "Maintenance", href: "/fleet/maintenance", icon: Wrench },
      { title: "Breakdowns", href: "/fleet/breakdowns", icon: Factory },
      { title: "Spare parts", href: "/fleet/spare-parts", icon: Boxes },
    ],
  },
  {
    label: "Finance",
    icon: HandCoins,
    items: [
      { title: "Invoices", href: "/finance/invoices", icon: FileText },
      { title: "Payments & receivables", href: "/finance/payments", icon: HandCoins },
      { title: "Deposits & refunds", href: "/finance/deposits", icon: CreditCard },
      { title: "Expenses & fuel", href: "/finance/expenses", icon: Fuel },
      { title: "Operator compensation", href: "/finance/operators", icon: Users },
      {
        title: "Financing & subsidies",
        href: "/finance/financing",
        icon: Shield,
      },
    ],
  },
  {
    label: "Intelligence",
    icon: BarChart3,
    items: [
      { title: "Operational analytics", href: "/analytics", icon: BarChart3 },
      {
        title: "AI intelligence",
        href: "/intelligence",
        icon: Bot,
        badge: "planned",
        disabled: true,
      },
      {
        title: "Digital twin",
        href: "/digital-twin",
        icon: Layers,
        badge: "planned",
        disabled: true,
      },
    ],
  },
  {
    label: "Administration",
    icon: Settings,
    items: [
      { title: "People", href: "/admin/people", icon: Users },
      { title: "Payroll", href: "/admin/payroll", icon: IdCard },
      { title: "Service catalogue", href: "/admin/services", icon: ClipboardList },
      { title: "Pricing", href: "/admin/pricing", icon: HandCoins },
      { title: "Organization settings", href: "/admin/settings", icon: Settings },
    ],
  },
];