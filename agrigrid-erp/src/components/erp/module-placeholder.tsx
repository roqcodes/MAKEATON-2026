import { Construction } from "lucide-react";

import { PageHeader } from "@/components/erp/page-header";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type ModulePlaceholderProps = {
  title: string;
  description: string;
  phase: string;
  domain: string;
};

export function ModulePlaceholder({ title, description, phase, domain }: ModulePlaceholderProps) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <div className="p-4 md:p-6">
        <Card className="max-w-2xl border-dashed">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Construction className="size-4 text-muted-foreground" />
              Planned in {phase}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <p className="text-sm text-muted-foreground">
              This route is scaffolded for parallel development. Business logic belongs in the{" "}
              <strong className="font-medium text-foreground">{domain}</strong> domain per{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-xs">docs/prompts/{phase}.md</code>.
            </p>
            <Alert>
              <AlertTitle>Not implemented in Phase 00</AlertTitle>
              <AlertDescription>
                Shared shell, navigation, schema and design system are ready. Feature workflows start in
                the assigned implementation phase.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>
    </>
  );
}