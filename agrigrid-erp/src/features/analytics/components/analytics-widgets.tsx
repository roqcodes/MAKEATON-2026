import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function ChartCard({
  title,
  description,
  isDemo = true,
  children,
}: {
  title: string;
  description?: string;
  isDemo?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Card className="border-border/80 shadow-sm">
      <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
        <div>
          <CardTitle className="text-base">{title}</CardTitle>
          {description ? <CardDescription className="text-xs">{description}</CardDescription> : null}
        </div>
        {isDemo ? (
          <Badge variant="outline" className="text-[10px] text-muted-foreground">
            Sample data
          </Badge>
        ) : null}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
