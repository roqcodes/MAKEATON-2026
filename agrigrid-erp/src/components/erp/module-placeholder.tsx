import { Construction } from "lucide-react";

import { PageHeader } from "@/components/erp/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type ModulePlaceholderProps = {
  title: string;
  description: string;
  phase: string;
  domain: string;
};

export function ModulePlaceholder({ title, description }: ModulePlaceholderProps) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <div className="p-4 md:p-6">
        <Card className="max-w-2xl border-dashed">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Construction className="size-4 text-muted-foreground" />
              Coming soon
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              This area is not available in the current release.
            </p>
          </CardContent>
        </Card>
      </div>
    </>
  );
}