import { Banknote, ClipboardList, Sun, UserRound } from "lucide-react";

export const opsNavigation = [
  { href: "/ops", label: "Today", icon: Sun, match: (path: string) => path === "/ops" },
  { href: "/ops/jobs", label: "Jobs", icon: ClipboardList, match: (path: string) => path.startsWith("/ops/jobs") },
  { href: "/ops/pay", label: "Pay", icon: Banknote, match: (path: string) => path.startsWith("/ops/pay") },
  { href: "/ops/me", label: "Me", icon: UserRound, match: (path: string) => path.startsWith("/ops/me") },
] as const;
