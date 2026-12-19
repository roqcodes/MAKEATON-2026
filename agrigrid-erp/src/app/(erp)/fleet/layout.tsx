import { FleetProvider } from "@/features/fleet/fleet-store";

export default function FleetLayout({ children }: { children: React.ReactNode }) {
  return <FleetProvider>{children}</FleetProvider>;
}
