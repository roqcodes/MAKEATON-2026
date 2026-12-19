import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Boxes,
  Factory,
  CalendarDays,
  ClipboardList,
  CreditCard,
  FileText,
  Fuel,
  Gauge,
  Hammer,
  HandCoins,
  IdCard,
  Layers,
  LayoutDashboard,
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

/** Eight operating domains. Deferred modules stay out of this list. */
export const erpNavigation: NavGroup[] = [
  {
    label: "Overview",
    icon: Gauge,
    items: [
      { title: "Dashboard", href: "/overview", icon: Gauge },
      { title: "Performance", href: "/analytics", icon: BarChart3 },
    ],
  },
  {
    label: "Customers",
    icon: Users,
    items: [
      { title: "Farmers", href: "/customers", icon: Users },
      { title: "Fields", href: "/fields", icon: Layers },
      { title: "Villages & groups", href: "/villages", icon: MapPin },
    ],
  },
  {
    label: "Bookings",
    icon: CalendarDays,
    items: [
      { title: "Bookings", href: "/bookings", icon: CalendarDays },
      { title: "Enquiries", href: "/enquiries", icon: MessageSquare },
    ],
  },
  {
    label: "Operations",
    icon: ClipboardList,
    items: [
      { title: "Schedule", href: "/schedule", icon: CalendarDays },
      { title: "Work orders", href: "/work-orders", icon: ClipboardList },
      { title: "Active jobs", href: "/active-jobs", icon: Tractor },
    ],
  },
  {
    label: "Fleet",
    icon: Tractor,
    items: [
      { title: "Fleet", href: "/fleet", icon: LayoutDashboard },
      { title: "Machinery", href: "/fleet/machinery", icon: Tractor },
      { title: "Small tools", href: "/fleet/tools", icon: Hammer },
      { title: "Tool rentals", href: "/fleet/tool-rentals", icon: Package },
      { title: "Maintenance", href: "/fleet/maintenance", icon: Wrench },
      { title: "Breakdowns", href: "/fleet/breakdowns", icon: Factory },
      { title: "Spare parts", href: "/fleet/spare-parts", icon: Boxes },
    ],
  },
  {
    label: "Workforce",
    icon: IdCard,
    items: [
      { title: "Staff", href: "/admin/people", icon: Users },
      { title: "Operators", href: "/operators", icon: Tractor },
      { title: "Payroll", href: "/admin/payroll", icon: IdCard },
    ],
  },
  {
    label: "Finance",
    icon: HandCoins,
    items: [
      { title: "Invoices", href: "/finance/invoices", icon: FileText },
      { title: "Payments", href: "/finance/payments", icon: HandCoins },
      { title: "Deposits & refunds", href: "/finance/deposits", icon: CreditCard },
      { title: "Expenses & fuel", href: "/finance/expenses", icon: Fuel },
      { title: "Operator pay", href: "/finance/operators", icon: Users },
      { title: "Loans & subsidies", href: "/finance/financing", icon: Shield },
    ],
  },
  {
    label: "Settings",
    icon: Settings,
    items: [
      { title: "Organization", href: "/admin/settings", icon: Settings },
      { title: "Service catalogue", href: "/admin/services", icon: ClipboardList },
      { title: "Pricing", href: "/admin/pricing", icon: HandCoins },
    ],
  },
];
