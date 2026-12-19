import { TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

type FleetTabsListProps = {
  children: React.ReactNode;
  className?: string;
};

export function FleetTabsList({ children, className }: FleetTabsListProps) {
  return (
    <TabsList
      className={cn(
        "h-9 rounded-xl border border-border/60 bg-canvas p-1 shadow-soft",
        className,
      )}
    >
      {children}
    </TabsList>
  );
}

export function FleetTabTrigger({
  children,
  value,
}: {
  children: React.ReactNode;
  value: string;
}) {
  return (
    <TabsTrigger value={value} className="rounded-lg text-xs sm:text-sm">
      {children}
    </TabsTrigger>
  );
}