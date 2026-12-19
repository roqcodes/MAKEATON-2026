"use client";

import { useMemo, useState, useTransition } from "react";
import { Layers, Plus } from "lucide-react";
import { toast } from "sonner";

import { BighaAcreField } from "@/components/erp/bigha-acre-field";
import { EmptyState } from "@/components/erp/empty-state";
import { EntityDrawer } from "@/components/erp/entity-drawer";
import { FilterBar, FilterField } from "@/components/erp/filter-bar";
import { PageHeader } from "@/components/erp/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fetchFieldsPageAction, saveFieldAction } from "@/features/customers/actions";
import type { Customer, Field, Village } from "@/lib/domain/customers/types";
import type { OrgContext } from "@/lib/services/org";

type FieldsPageProps = {
  fields: Field[];
  customers: Customer[];
  villages: Village[];
  org: OrgContext;
};

export function FieldsPage({ fields: initialFields, customers, villages, org }: FieldsPageProps) {
  const [fields, setFields] = useState(initialFields);
  const [customerFilter, setCustomerFilter] = useState("all");
  const [villageFilter, setVillageFilter] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Field | null>(null);
  const [pending, startTransition] = useTransition();

  const customerMap = useMemo(() => new Map(customers.map((c) => [c.id, c.displayName])), [customers]);
  const villageMap = useMemo(() => new Map(villages.map((v) => [v.id, v.name])), [villages]);

  const filtered = fields.filter((f) => {
    if (customerFilter !== "all" && f.customerId !== customerFilter) return false;
    if (villageFilter !== "all" && f.villageId !== villageFilter) return false;
    return true;
  });

  function refresh() {
    startTransition(async () => {
      const data = await fetchFieldsPageAction({
        customerId: customerFilter !== "all" ? customerFilter : undefined,
        villageId: villageFilter !== "all" ? villageFilter : undefined,
      });
      setFields(data.fields);
    });
  }

  const [formCustomerId, setFormCustomerId] = useState(customers[0]?.id ?? "");
  const [formVillageId, setFormVillageId] = useState("none");
  const [label, setLabel] = useState("");
  const [crop, setCrop] = useState("");
  const [bigha, setBigha] = useState<number | null>(null);
  const [acres, setAcres] = useState<number | null>(null);

  function openForm(field?: Field) {
    setEditing(field ?? null);
    setFormCustomerId(field?.customerId ?? customers[0]?.id ?? "");
    setFormVillageId(field?.villageId ?? "none");
    setLabel(field?.label ?? "");
    setCrop(field?.cropSeason ?? "");
    setBigha(field?.enteredValue ?? null);
    setAcres(field?.areaAcres ?? null);
    setFormOpen(true);
  }

  function saveField() {
    if (!formCustomerId) {
      toast.error("Select a customer");
      return;
    }
    startTransition(async () => {
      const result = await saveFieldAction({
        id: editing?.id,
        customerId: formCustomerId,
        villageId: formVillageId === "none" ? null : formVillageId,
        label: label || null,
        cropSeason: crop || null,
        bigha: bigha ?? undefined,
        areaAcres: acres ?? undefined,
      });
      if (!result.ok) {
        toast.error(result.error.message);
        return;
      }
      toast.success(editing ? "Field updated" : "Field created");
      setFields((prev) => {
        const idx = prev.findIndex((f) => f.id === result.data.id);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = result.data;
          return next;
        }
        return [result.data, ...prev];
      });
      setFormOpen(false);
    });
  }

  return (
    <>
      <PageHeader
        title="Fields"
        description={`Field records with bigha entry and canonical acres (${org.bighaDistrictLabel ?? "MP"} factor ${org.bighaToAcreFactor}).`}
        crumbs={[{ label: "Customers & demand", href: "/fields" }, { label: "Fields" }]}
        actions={
          <Button size="sm" onClick={() => openForm()}>
            <Plus className="size-4" />
            Add field
          </Button>
        }
      />
      <div className="flex flex-col gap-4 p-4 md:p-6">
        <FilterBar>
          <FilterField label="Customer">
            <Select value={customerFilter} onValueChange={(v) => v && setCustomerFilter(v)}>
              <SelectTrigger>
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All customers</SelectItem>
                {customers.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.displayName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterField>
          <FilterField label="Village">
            <Select value={villageFilter} onValueChange={(v) => v && setVillageFilter(v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All villages</SelectItem>
                {villages.map((v) => (
                  <SelectItem key={v.id} value={v.id}>
                    {v.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterField>
          <Button variant="outline" size="sm" onClick={refresh} disabled={pending}>
            Apply
          </Button>
        </FilterBar>

        <Card>
          <CardContent className="p-0">
            {filtered.length === 0 ? (
              <EmptyState
                icon={Layers}
                title="No fields"
                description="Create a field with bigha — acres are computed for dispatch."
                action={{ label: "Add field", onClick: () => openForm() }}
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Field</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Village</TableHead>
                    <TableHead className="text-right">Acres</TableHead>
                    <TableHead className="text-right">Bigha entered</TableHead>
                    <TableHead>Crop</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((f) => (
                    <TableRow key={f.id} className="cursor-pointer" onClick={() => openForm(f)}>
                      <TableCell className="font-medium">{f.label ?? "—"}</TableCell>
                      <TableCell>{customerMap.get(f.customerId)}</TableCell>
                      <TableCell>{f.villageId ? villageMap.get(f.villageId) : "—"}</TableCell>
                      <TableCell className="text-right font-medium tabular-nums">
                        {f.areaAcres.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-muted-foreground">
                        {f.enteredValue != null ? `${f.enteredValue} @ ${f.bighaFactorUsed}` : "—"}
                      </TableCell>
                      <TableCell>{f.cropSeason ?? "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <EntityDrawer
        open={formOpen}
        onOpenChange={setFormOpen}
        title={editing ? "Edit field" : "New field"}
        footer={
          <Button className="w-full" onClick={saveField} disabled={pending}>
            Save field
          </Button>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label>Customer</Label>
            <Select value={formCustomerId} onValueChange={(v) => v && setFormCustomerId(v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {customers.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.displayName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Field name</Label>
            <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="North plot" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Village</Label>
            <Select value={formVillageId} onValueChange={(v) => v && setFormVillageId(v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                {villages.map((v) => (
                  <SelectItem key={v.id} value={v.id}>
                    {v.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <BighaAcreField
            factor={org.bighaToAcreFactor}
            factorLabel={org.bighaDistrictLabel ?? undefined}
            defaultBigha={bigha ?? undefined}
            onBighaChange={(b, a) => {
              setBigha(b);
              setAcres(a);
            }}
          />
          <div className="flex flex-col gap-1.5">
            <Label>Crop / season note</Label>
            <Input value={crop} onChange={(e) => setCrop(e.target.value)} />
          </div>
        </div>
      </EntityDrawer>
    </>
  );
}