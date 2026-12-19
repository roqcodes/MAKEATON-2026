import { PageBody, PageHeader } from "@/components/erp/page-header";

type FleetPageShellProps = {
  title: string;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
  children: React.ReactNode;
};

export function FleetPageShell({ title, actions, meta, children }: FleetPageShellProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader title={title} actions={actions} meta={meta} />
      <PageBody>{children}</PageBody>
    </div>
  );
}