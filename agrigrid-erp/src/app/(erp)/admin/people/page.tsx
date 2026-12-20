import { Suspense } from "react";

import { PeopleDirectory } from "@/features/hr/components/people-directory";

export default function PeopleDirectoryPage() {
  return (
    <Suspense fallback={<div className="erp-page-body text-sm text-muted-foreground">Loading people…</div>}>
      <PeopleDirectory />
    </Suspense>
  );
}