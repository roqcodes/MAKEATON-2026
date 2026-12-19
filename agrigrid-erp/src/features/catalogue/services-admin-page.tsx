"use client";

import { useEffect, useState, useTransition } from "react";
import { Settings2 } from "lucide-react";
import { toast } from "sonner";

import { EntityDrawer } from "@/components/erp/entity-drawer";
import { PageHeader } from "@/components/erp/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { fetchCatalogueAction, saveCatalogItemAction } from "@/features/catalogue/actions";
import type { PricingAgreement, ServiceCatalogItem } from "@/lib/domain/customers/types";
import type { FarmerGroup } from "@/lib/domain/customers/types";
import { previewHindiBookingConfirmation } from "@/lib/domain/messages/hi";

type ServicesAdminPageProps = {
  catalog: ServiceCatalogItem[];
  groups: FarmerGroup[];
  agreements: PricingAgreement[];
};

export function ServicesAdminPage({ catalog: initial, groups, agreements }: ServicesAdminPageProps) {
  const [catalog, setCatalog] = useState(initial);
  const [editing, setEditing] = useState<ServiceCatalogItem | null>(null);
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [hiPreview, setHiPreview] = useState(() => previewHindiBookingConfirmation({}));

  return (
    <>
      <PageHeader
        title="Service catalogue"
        description="Rotavation, seed drill, combine, straw reaper, and tool rental SKUs with resource metadata for scheduling checks."
        crumbs={[
          { label: "Administration", href: "/admin/services" },
          { label: "Services" },
        ]}
        actions={
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
          >
            <Settings2 className="size-4" />
            Add SKU
          </Button>
        }
      />
      <div className="flex flex-col gap-4 p-4 md:p-6">
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Unit</TableHead>
                  <TableHead className="text-right">Default rate</TableHead>
                  <TableHead>Resources</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {catalog.map((item) => (
                  <TableRow
                    key={item.id}
                    className="cursor-pointer"
                    onClick={() => {
                      setEditing(item);
                      setOpen(true);
                    }}
                  >
                    <TableCell className="font-mono text-xs">{item.code}</TableCell>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell>{item.defaultUnit}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      ₹{item.defaultRateInr.toLocaleString("en-IN")}
                    </TableCell>
                    <TableCell className="max-w-[12rem] truncate text-xs text-muted-foreground">
                      {item.resourceRequirements
                        ? JSON.stringify(item.resourceRequirements)
                        : "—"}
                    </TableCell>
                    <TableCell>
                      {item.isActive ? (
                        <Badge variant="outline" className="border-success text-success">
                          Active
                        </Badge>
                      ) : (
                        <Badge variant="outline">Inactive</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-2 p-4">
            <h3 className="text-sm font-medium">Hindi booking confirmation preview (Phase 02)</h3>
            <pre className="whitespace-pre-wrap rounded-md border bg-muted/30 p-3 text-sm leading-relaxed">
              {hiPreview}
            </pre>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                setHiPreview(
                  previewHindiBookingConfirmation({
                    serviceName: catalog[0]?.name ?? "Seed Drill",
                  }),
                )
              }
            >
              Refresh sample
            </Button>
          </CardContent>
        </Card>

        {groups.length > 0 ? (
          <p className="text-xs text-muted-foreground">
            {agreements.length} group pricing agreement(s) on file — applied at quote time in Phase 02.
          </p>
        ) : null}
      </div>

      <CatalogEditorDrawer
        open={open}
        onOpenChange={setOpen}
        item={editing}
        pending={pending}
        onSave={(input) =>
          startTransition(async () => {
            const result = await saveCatalogItemAction(input);
            if (!result.ok) {
              toast.error(result.error.message);
              return;
            }
            const fresh = await fetchCatalogueAction();
            setCatalog(fresh.catalog);
            toast.success("Service saved");
            setOpen(false);
          })
        }
      />
    </>
  );
}

function CatalogEditorDrawer({
  open,
  onOpenChange,
  item,
  pending,
  onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  item: ServiceCatalogItem | null;
  pending: boolean;
  onSave: (input: Parameters<typeof saveCatalogItemAction>[0]) => void;
}) {
  const [code, setCode] = useState(item?.code ?? "");
  const [name, setName] = useState(item?.name ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [unit, setUnit] = useState(item?.defaultUnit ?? "acre");
  const [rate, setRate] = useState(String(item?.defaultRateInr ?? ""));
  const [requiresOperator, setRequiresOperator] = useState(item?.requiresOperator ?? true);
  const [requiresTractor, setRequiresTractor] = useState(item?.requiresTractor ?? false);
  const [isActive, setIsActive] = useState(item?.isActive ?? true);
  const [meta, setMeta] = useState(
    item?.resourceRequirements ? JSON.stringify(item.resourceRequirements, null, 2) : "",
  );

  useEffect(() => {
    if (!open) return;
    setCode(item?.code ?? "");
    setName(item?.name ?? "");
    setDescription(item?.description ?? "");
    setUnit(item?.defaultUnit ?? "acre");
    setRate(String(item?.defaultRateInr ?? ""));
    setRequiresOperator(item?.requiresOperator ?? true);
    setRequiresTractor(item?.requiresTractor ?? false);
    setIsActive(item?.isActive ?? true);
    setMeta(item?.resourceRequirements ? JSON.stringify(item.resourceRequirements, null, 2) : "");
  }, [open, item]);

  return (
    <EntityDrawer
      open={open}
      onOpenChange={onOpenChange}
      title={item ? "Edit service" : "New service"}
      footer={
        <Button
          className="w-full"
          disabled={pending}
          onClick={() => {
            let resourceRequirements: Record<string, unknown> | null = null;
            if (meta.trim()) {
              try {
                resourceRequirements = JSON.parse(meta) as Record<string, unknown>;
              } catch {
                toast.error("Resource metadata must be valid JSON");
                return;
              }
            }
            onSave({
              id: item?.id,
              code,
              name,
              description: description || null,
              defaultUnit: unit,
              defaultRateInr: Number(rate),
              requiresOperator,
              requiresTractor,
              isActive,
              resourceRequirements,
            });
          }}
        >
          Save service
        </Button>
      }
    >
      <div className="flex flex-col gap-3">
        <FormRow label="Code">
          <Input value={code} onChange={(e) => setCode(e.target.value)} className="font-mono text-sm" />
        </FormRow>
        <FormRow label="Name">
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </FormRow>
        <FormRow label="Description">
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
        </FormRow>
        <FormRow label="Default unit">
          <Input value={unit} onChange={(e) => setUnit(e.target.value)} />
        </FormRow>
        <FormRow label="Default rate (INR)">
          <Input
            inputMode="decimal"
            className="tabular-nums"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
          />
        </FormRow>
        <div className="flex items-center justify-between">
          <Label>Requires operator</Label>
          <Switch checked={requiresOperator} onCheckedChange={setRequiresOperator} />
        </div>
        <div className="flex items-center justify-between">
          <Label>Requires tractor</Label>
          <Switch checked={requiresTractor} onCheckedChange={setRequiresTractor} />
        </div>
        <div className="flex items-center justify-between">
          <Label>Active</Label>
          <Switch checked={isActive} onCheckedChange={setIsActive} />
        </div>
        <FormRow label="Resource requirements (JSON)">
          <Textarea value={meta} onChange={(e) => setMeta(e.target.value)} rows={4} className="font-mono text-xs" />
        </FormRow>
      </div>
    </EntityDrawer>
  );
}

function FormRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}