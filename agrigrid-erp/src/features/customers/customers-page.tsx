"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { Languages, MapPin, Phone, Plus, UserRound, Users } from "lucide-react";
import { toast } from "sonner";

import { ActivityTimeline } from "@/components/erp/activity-timeline";
import { EmptyState } from "@/components/erp/empty-state";
import { EntityDrawer } from "@/components/erp/entity-drawer";
import { ErpTable, tableCellTruncate } from "@/components/erp/erp-table";
import { FilterActions, FilterBar, FilterField } from "@/components/erp/filter-bar";
import { erpControlClass, FormField } from "@/components/erp/form-field";
import { ImagePasteField } from "@/components/erp/image-paste-field";
import { PageBody, PageHeader } from "@/components/erp/page-header";
import { SearchField } from "@/components/erp/search-field";
import { PhoneInput } from "@/components/erp/phone-input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import type {
  Customer,
  FarmerGroup,
  PricingAgreement,
  Village,
} from "@/lib/domain/customers/types";
import type { OrgContext } from "@/lib/services/org";
import { fetchCustomerDetailAction, fetchCustomersAction, saveCustomerAction } from "@/features/customers/actions";

type CustomersPageProps = {
  initialCustomers: Customer[];
  villages: Village[];
  org: OrgContext;
};

export function CustomersPage({ initialCustomers, villages, org }: CustomersPageProps) {
  const [customers, setCustomers] = useState(initialCustomers);
  const [search, setSearch] = useState("");
  const [villageFilter, setVillageFilter] = useState<string>("all");
  const [kindFilter, setKindFilter] = useState<string>("all");
  const [balanceFilter, setBalanceFilter] = useState<string>("all");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [detail, setDetail] = useState<Awaited<ReturnType<typeof fetchCustomerDetailAction>> | null>(
    null,
  );
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [pending, startTransition] = useTransition();

  const villageMap = useMemo(
    () => new Map(villages.map((v) => [v.id, v.name])),
    [villages],
  );

  const filtered = useMemo(() => {
    return customers.filter((c) => {
      if (villageFilter !== "all" && c.villageId !== villageFilter) return false;
      if (kindFilter !== "all" && c.kind !== kindFilter) return false;
      if (balanceFilter === "yes" && !c.hasBalance) return false;
      if (balanceFilter === "no" && c.hasBalance) return false;
      if (search) {
        const q = search.toLowerCase();
        if (!c.displayName.toLowerCase().includes(q) && !(c.phone?.includes(q) ?? false)) {
          return false;
        }
      }
      return true;
    });
  }, [customers, search, villageFilter, kindFilter, balanceFilter]);

  const refreshList = useCallback(() => {
    startTransition(async () => {
      const rows = await fetchCustomersAction({
        search: search || undefined,
        villageId: villageFilter !== "all" ? villageFilter : undefined,
        kind: kindFilter !== "all" ? (kindFilter as Customer["kind"]) : undefined,
        hasBalance:
          balanceFilter === "yes" ? true : balanceFilter === "no" ? false : undefined,
      });
      setCustomers(rows);
    });
  }, [search, villageFilter, kindFilter, balanceFilter]);

  async function openDetail(id: string) {
    setDetailId(id);
    setDrawerOpen(true);
    const data = await fetchCustomerDetailAction(id);
    setDetail(data);
  }

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(customer: Customer) {
    setEditing(customer);
    setFormOpen(true);
  }

  return (
    <>
      <PageHeader
        title="Farmers & customers"
        description={`Unified farmer and commercial records for ${org.name}. Search by name or phone; group pricing appears on detail.`}
        crumbs={[
          { label: "Customers", href: "/customers" },
          { label: "Farmers & customers" },
        ]}
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="size-4" />
            New customer
          </Button>
        }
      />
      <PageBody>
        <FilterBar>
          <FilterField label="Search" className="sm:min-w-[14rem] sm:max-w-md">
            <SearchField
              placeholder="Name or phone"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onBlur={refreshList}
              onClear={() => setSearch("")}
            />
          </FilterField>
          <FilterField label="Village">
            <Select value={villageFilter} onValueChange={(v) => v && setVillageFilter(v)}>
              <SelectTrigger className={erpControlClass}>
                <SelectValue placeholder="All villages" />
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
          <FilterField label="Type">
            <Select value={kindFilter} onValueChange={(v) => v && setKindFilter(v)}>
              <SelectTrigger className={erpControlClass}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                <SelectItem value="farmer">Farmer</SelectItem>
                <SelectItem value="commercial">Commercial</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>
          <FilterField label="Balance (read-only)">
            <Select value={balanceFilter} onValueChange={(v) => v && setBalanceFilter(v)}>
              <SelectTrigger className={erpControlClass}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Any</SelectItem>
                <SelectItem value="yes">Has balance</SelectItem>
                <SelectItem value="no">Clear</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>
          <FilterActions>
            <Button variant="outline" size="sm" onClick={refreshList} disabled={pending}>
              Apply filters
            </Button>
          </FilterActions>
        </FilterBar>

        <ErpTable flush={filtered.length === 0}>
            {filtered.length === 0 ? (
              <EmptyState
                icon={UserRound}
                title="No customers match"
                description="Adjust filters or add a farmer / commercial account."
                action={{ label: "New customer", onClick: openCreate }}
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Village</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Language</TableHead>
                    <TableHead className="text-right">Balance</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((c) => (
                    <TableRow
                      key={c.id}
                      className="cursor-pointer"
                      onClick={() => openDetail(c.id)}
                    >
                      <TableCell className="font-medium">
                        <span className={tableCellTruncate} title={c.displayName}>
                          {c.displayName}
                        </span>
                      </TableCell>
                      <TableCell className="tabular-nums whitespace-nowrap">
                        {c.phone ?? "—"}
                      </TableCell>
                      <TableCell>
                        <span
                          className={tableCellTruncate}
                          title={c.villageId ? villageMap.get(c.villageId) : undefined}
                        >
                          {c.villageId ? villageMap.get(c.villageId) : "—"}
                        </span>
                      </TableCell>
                      <TableCell className="capitalize">{c.kind}</TableCell>
                      <TableCell className="uppercase">{c.languagePreference}</TableCell>
                      <TableCell className="text-right">
                        {c.hasBalance ? (
                          <Badge variant="outline" className="border-warning text-warning">
                            Outstanding
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground text-sm">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
        </ErpTable>
      </PageBody>

      <EntityDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        title={detail?.customer?.displayName ?? "Customer"}
        description={
          detail?.customer?.phone ? `Phone ${detail.customer.phone}` : "Customer detail"
        }
        footer={
          detail?.customer ? (
            <Button variant="outline" size="sm" onClick={() => openEdit(detail.customer!)}>
              Edit customer
            </Button>
          ) : null
        }
      >
        {detail?.customer ? (
          <div className="flex flex-col gap-4">
            <GroupPricingSummary
              customer={detail.customer}
              groups={detail.groups}
              agreements={detail.agreements}
            />
            <section className="space-y-2">
              <h4 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Fields
              </h4>
              {detail.fields.length === 0 ? (
                <p className="text-sm text-muted-foreground">No fields yet.</p>
              ) : (
                <ul className="space-y-2">
                  {detail.fields.map((f) => (
                    <li key={f.id} className="rounded-md border p-2 text-sm">
                      <FieldSummaryRow
                        primary={f.label ?? "Field"}
                        secondary={`${f.areaAcres.toFixed(2)} ac${
                          f.enteredValue ? ` (${f.enteredValue} bigha @ ${f.bighaFactorUsed})` : ""
                        }`}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="space-y-2">
              <h4 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Recent enquiries
              </h4>
              <ActivityTimeline
                items={detail.enquiries.map((e) => ({
                  id: e.id,
                  title: `${e.channel.replace("_", " ")} · ${e.status}`,
                  description: e.requestedService ?? e.notes,
                  timestamp: e.createdAt,
                  tone: e.channel === "missed_call" ? "warning" : "default",
                }))}
                emptyLabel="No enquiries logged."
              />
            </section>
            <section className="space-y-2">
              <h4 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Service history
              </h4>
              <p className="text-sm text-muted-foreground">
                Bookings and work orders appear here once scheduled.
              </p>
            </section>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Loading…</p>
        )}
      </EntityDrawer>

      <CustomerFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        villages={villages}
        customer={editing}
        onSaved={(saved) => {
          setCustomers((prev) => {
            const idx = prev.findIndex((c) => c.id === saved.id);
            if (idx >= 0) {
              const next = [...prev];
              next[idx] = saved;
              return next;
            }
            return [saved, ...prev];
          });
          if (detailId === saved.id) void fetchCustomerDetailAction(saved.id).then(setDetail);
        }}
      />
    </>
  );
}

function FieldSummaryRow({ primary, secondary }: { primary: string; secondary: string }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="font-medium">{primary}</span>
      <span className="tabular-nums text-muted-foreground">{secondary}</span>
    </div>
  );
}

function GroupPricingSummary({
  customer,
  groups,
  agreements,
}: {
  customer: Customer;
  groups: FarmerGroup[];
  agreements: PricingAgreement[];
}) {
  const group = customer.farmerGroupId
    ? groups.find((g) => g.id === customer.farmerGroupId)
    : null;
  const groupRates = group
    ? agreements.filter((a) => a.farmerGroupId === group.id)
    : [];

  if (!group) {
    return (
      <p className="text-sm text-muted-foreground">Not linked to a farmer group pricing agreement.</p>
    );
  }

  return (
    <TableCard title="Group pricing" badge={group.name}>
      <ul className="space-y-1 text-sm">
        {groupRates.length === 0 ? (
          <li className="text-muted-foreground">No active rate overrides.</li>
        ) : (
          groupRates.map((a) => (
            <li key={a.id} className="flex justify-between tabular-nums">
              <span>Service SKU</span>
              <span>
                ₹{a.rateInr.toLocaleString("en-IN")}/{a.unit}
              </span>
            </li>
          ))
        )}
      </ul>
    </TableCard>
  );
}

function TableCard({
  title,
  badge,
  children,
}: {
  title: string;
  badge?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border bg-muted/20 p-3">
      <div className="mb-2 flex items-center gap-2">
        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {title}
        </span>
        {badge ? <Badge variant="secondary">{badge}</Badge> : null}
      </div>
      {children}
    </div>
  );
}

function CustomerFormDialog({
  open,
  onOpenChange,
  villages,
  customer,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  villages: Village[];
  customer: Customer | null;
  onSaved: (c: Customer) => void;
}) {
  const [pending, startTransition] = useTransition();
  const [kind, setKind] = useState<Customer["kind"]>(customer?.kind ?? "farmer");
  const [displayName, setDisplayName] = useState(customer?.displayName ?? "");
  const [phone, setPhone] = useState(customer?.phone ?? "");
  const [villageId, setVillageId] = useState(customer?.villageId ?? "none");
  const [language, setLanguage] = useState<Customer["languagePreference"]>(
    customer?.languagePreference ?? "hi",
  );
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(customer?.photoDataUrl);

  useEffect(() => {
    if (!open) return;
    setKind(customer?.kind ?? "farmer");
    setDisplayName(customer?.displayName ?? "");
    setPhone(customer?.phone ?? "");
    setVillageId(customer?.villageId ?? "none");
    setLanguage(customer?.languagePreference ?? "hi");
    setPhotoDataUrl(customer?.photoDataUrl);
  }, [open, customer]);

  const selectedVillageLabel =
    villageId === "none" ? "—" : villages.find((v) => v.id === villageId)?.name;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const result = await saveCustomerAction({
        id: customer?.id,
        kind,
        displayName,
        phone,
        villageId: villageId === "none" ? null : villageId,
        farmerGroupId: customer?.farmerGroupId ?? null,
        languagePreference: language,
        photoDataUrl: photoDataUrl ?? null,
      });
      if (!result.ok) {
        toast.error(result.error.message);
        return;
      }
      toast.success(customer ? "Customer updated" : "Customer created");
      onSaved(result.data);
      onOpenChange(false);
    });
  }

  return (
    <EntityDrawer
      open={open}
      onOpenChange={onOpenChange}
      title={customer ? "Edit customer" : "New customer"}
      description="Primary phone must be unique per organization."
      footer={
        <Button className="w-full" type="submit" form="customer-form" disabled={pending}>
          Save customer
        </Button>
      }
    >
      <form id="customer-form" className="flex flex-col gap-4" onSubmit={submit}>
        <ImagePasteField
          label={kind === "farmer" ? "Farmer photo" : "Photo"}
          value={photoDataUrl}
          onChange={setPhotoDataUrl}
        />
        <FormField label="Type" icon={Users} required>
          <Select value={kind} onValueChange={(v) => v && setKind(v as Customer["kind"])}>
            <SelectTrigger className={erpControlClass}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="farmer">Farmer</SelectItem>
              <SelectItem value="commercial">Commercial</SelectItem>
            </SelectContent>
          </Select>
        </FormField>
        <FormField label="Display name" htmlFor="c-name" icon={UserRound} required>
          <Input
            id="c-name"
            className={erpControlClass}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
          />
        </FormField>
        <FormField label="Phone" htmlFor="c-phone" icon={Phone} required>
          <PhoneInput
            id="c-phone"
            className={erpControlClass}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />
        </FormField>
        <FormField label="Village" icon={MapPin}>
          <Select value={villageId} onValueChange={(v) => v && setVillageId(v)}>
            <SelectTrigger className={erpControlClass}>
              <SelectValue placeholder="Optional">{selectedVillageLabel}</SelectValue>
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
        </FormField>
        <FormField label="Preferred language" icon={Languages}>
          <Select
            value={language}
            onValueChange={(v) => v && setLanguage(v as Customer["languagePreference"])}
          >
            <SelectTrigger className={erpControlClass}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="hi">Hindi</SelectItem>
              <SelectItem value="en">English</SelectItem>
            </SelectContent>
          </Select>
        </FormField>
      </form>
    </EntityDrawer>
  );
}
