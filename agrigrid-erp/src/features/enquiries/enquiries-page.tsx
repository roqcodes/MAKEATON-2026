"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { MessageSquare, PhoneMissed, Plus } from "lucide-react";
import { differenceInHours } from "date-fns";
import { toast } from "sonner";

import { ActivityTimeline } from "@/components/erp/activity-timeline";
import { EmptyState } from "@/components/erp/empty-state";
import { EntityDrawer } from "@/components/erp/entity-drawer";
import { ErpTable } from "@/components/erp/erp-table";
import { PageHeader } from "@/components/erp/page-header";
import { PhoneInput } from "@/components/erp/phone-input";
import { StatusBadge } from "@/components/erp/status-badge";
import { Badge } from "@/components/ui/badge";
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
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fetchFieldsPageAction } from "@/features/customers/actions";
import {
  addCommunicationAction,
  convertEnquiryAction,
  createEnquiryAction,
  fetchEnquiryDetailAction,
  fetchEnquiriesAction,
} from "@/features/enquiries/actions";
import type { Customer, Field, ServiceCatalogItem, Village } from "@/lib/domain/customers/types";
import type { Enquiry, EnquiryChannel } from "@/lib/domain/enquiries/types";
import { enquiryStatusToOperational } from "@/lib/domain/status";
import { cn } from "@/lib/utils";

type EnquiriesPageProps = {
  enquiries: Enquiry[];
  customers: Customer[];
  villages: Village[];
  catalog: ServiceCatalogItem[];
};

const channels: { value: EnquiryChannel; label: string }[] = [
  { value: "missed_call", label: "Missed call" },
  { value: "phone", label: "Phone" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "walk_in", label: "Walk-in" },
];

export function EnquiriesPage({
  enquiries: initial,
  customers,
  villages,
  catalog,
}: EnquiriesPageProps) {
  const [enquiries, setEnquiries] = useState(initial);
  const [selectedId, setSelectedId] = useState<string | null>(initial[0]?.id ?? null);
  const [detail, setDetail] = useState<Awaited<ReturnType<typeof fetchEnquiryDetailAction>> | null>(
    null,
  );
  const [createOpen, setCreateOpen] = useState(false);
  const [convertOpen, setConvertOpen] = useState(false);
  const [pending] = useTransition();

  const customerMap = useMemo(() => new Map(customers.map((c) => [c.id, c.displayName])), [customers]);
  const villageMap = useMemo(() => new Map(villages.map((v) => [v.id, v.name])), [villages]);

  useEffect(() => {
    if (initial[0]?.id) void loadDetail(initial[0].id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initial inbox snapshot only
  }, []);

  async function loadDetail(id: string) {
    setSelectedId(id);
    const data = await fetchEnquiryDetailAction(id);
    setDetail(data);
  }

  const [createChannel, setCreateChannel] = useState<EnquiryChannel>("phone");

  function logMissedCall() {
    setCreateChannel("missed_call");
    setCreateOpen(true);
  }

  return (
    <>
      <PageHeader
        title="Enquiries"
        description="Phone, missed calls, WhatsApp, and walk-ins. Link customers, log callbacks, convert to service requests for booking."
        crumbs={[{ label: "Customers & demand", href: "/enquiries" }, { label: "Enquiries" }]}
        actions={
          <>
            <Button size="sm" variant="outline" onClick={logMissedCall}>
              <PhoneMissed className="size-4" />
              Log missed call
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setCreateChannel("phone");
                setCreateOpen(true);
              }}
            >
              <Plus className="size-4" />
              New enquiry
            </Button>
          </>
        }
      />
      <div className="grid gap-4 p-4 md:grid-cols-5 md:p-6">
        <ErpTable flush={enquiries.length === 0} className="md:col-span-2">
            {enquiries.length === 0 ? (
              <EmptyState
                icon={MessageSquare}
                title="Inbox empty"
                description="Capture missed calls and walk-ins to feed the booking queue."
                action={{ label: "Log missed call", onClick: logMissedCall }}
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Channel</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {enquiries.map((e) => {
                    const overdue =
                      e.status === "open" && differenceInHours(new Date(), new Date(e.createdAt)) >= 24;
                    return (
                      <TableRow
                        key={e.id}
                        className={cn(
                          "cursor-pointer",
                          selectedId === e.id && "bg-muted/60",
                          overdue && "border-l-2 border-l-warning",
                        )}
                        onClick={() => loadDetail(e.id)}
                      >
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span className="capitalize">{e.channel.replace("_", " ")}</span>
                            {e.channel === "missed_call" ? (
                              <Badge variant="outline" className="border-warning text-warning">
                                Priority
                              </Badge>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell className="tabular-nums text-sm">
                          {e.customerId
                            ? customerMap.get(e.customerId)
                            : e.phone ?? "Unknown"}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={enquiryStatusToOperational(e.status)} />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
        </ErpTable>

        <Card className="md:col-span-3 rounded-2xl border border-border/60 bg-card shadow-soft">
          <CardContent className="flex flex-col gap-4 p-4">
            {!selectedId || !detail?.enquiry ? (
              <p className="text-sm text-muted-foreground">Select an enquiry to view timeline.</p>
            ) : (
              <>
                <EnquiryDetailHeader
                  enquiry={detail.enquiry}
                  villageMap={villageMap}
                  customerMap={customerMap}
                />
                <ActivityTimeline
                  items={detail.communications.map((c) => ({
                    id: c.id,
                    title: `${c.direction} · ${c.channel}`,
                    description: c.body,
                    timestamp: c.createdAt,
                  }))}
                />
                <CommunicationForm
                  enquiryId={detail.enquiry.id}
                  disabled={pending}
                  onLogged={() => loadDetail(detail.enquiry!.id)}
                />
                {detail.enquiry.status !== "converted" ? (
                  <Button size="sm" onClick={() => setConvertOpen(true)}>
                    Convert to service request
                  </Button>
                ) : (
                  <p className="text-sm text-success">Converted to service request (draft booking).</p>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <CreateEnquiryDrawer
        open={createOpen}
        onOpenChange={setCreateOpen}
        villages={villages}
        defaultChannel={createChannel}
        onCreated={async (e) => {
          setEnquiries(await fetchEnquiriesAction().then((d) => d.enquiries));
          await loadDetail(e.id);
          toast.success("Enquiry logged");
        }}
      />

      {detail?.enquiry ? (
        <ConvertDrawer
          open={convertOpen}
          onOpenChange={setConvertOpen}
          enquiry={detail.enquiry}
          customers={customers}
          catalog={catalog}
          fields={detail.fields}
          onConverted={async () => {
            setEnquiries(await fetchEnquiriesAction().then((d) => d.enquiries));
            await loadDetail(detail.enquiry!.id);
            toast.success("Service request created");
            setConvertOpen(false);
          }}
        />
      ) : null}
    </>
  );
}

function EnquiryDetailHeader({
  enquiry,
  villageMap,
  customerMap,
}: {
  enquiry: Enquiry;
  villageMap: Map<string, string>;
  customerMap: Map<string, string>;
}) {
  return (
    <div className="flex flex-col gap-1 border-b pb-3">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-medium capitalize">{enquiry.channel.replace("_", " ")}</h3>
        <StatusBadge status={enquiryStatusToOperational(enquiry.status)} />
      </div>
      <p className="text-sm text-muted-foreground">
        {enquiry.customerId
          ? customerMap.get(enquiry.customerId)
          : enquiry.phone ?? "Unlinked"}{" "}
        · {enquiry.villageId ? villageMap.get(enquiry.villageId) : "Village TBD"}
      </p>
      {enquiry.notes ? <p className="text-sm">{enquiry.notes}</p> : null}
    </div>
  );
}

function CommunicationForm({
  enquiryId,
  disabled,
  onLogged,
}: {
  enquiryId: string;
  disabled: boolean;
  onLogged: () => void;
}) {
  const [body, setBody] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex flex-col gap-2 border-t pt-3">
      <Label>Log callback / note</Label>
      <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={3} />
      <Button
        size="sm"
        variant="outline"
        disabled={disabled || pending || !body.trim()}
        onClick={() =>
          startTransition(async () => {
            const result = await addCommunicationAction({
              enquiryId,
              channel: "phone",
              direction: "outbound",
              body,
            });
            if (!result.ok) {
              toast.error(result.error.message);
              return;
            }
            setBody("");
            onLogged();
          })
        }
      >
        Add communication record
      </Button>
    </div>
  );
}

function CreateEnquiryDrawer({
  open,
  onOpenChange,
  villages,
  defaultChannel,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  villages: Village[];
  defaultChannel: EnquiryChannel;
  onCreated: (e: Enquiry) => void;
}) {
  const [channel, setChannel] = useState<EnquiryChannel>(defaultChannel);
  useEffect(() => {
    if (open) setChannel(defaultChannel);
  }, [open, defaultChannel]);
  const [phone, setPhone] = useState("");
  const [villageId, setVillageId] = useState("none");
  const [notes, setNotes] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <EntityDrawer
      open={open}
      onOpenChange={onOpenChange}
      title="New enquiry"
      footer={
        <Button
          className="w-full"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await createEnquiryAction({
                channel,
                phone: phone || null,
                villageId: villageId === "none" ? null : villageId,
                notes: notes || null,
              });
              if (!result.ok) {
                toast.error(result.error.message);
                return;
              }
              onCreated(result.data);
              onOpenChange(false);
            })
          }
        >
          Create enquiry
        </Button>
      }
    >
      <span className="sr-only" />
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label>Channel</Label>
          <Select value={channel} onValueChange={(v) => v && setChannel(v as EnquiryChannel)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {channels.map((c) => (
                <SelectItem key={c.value} value={c.value}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Phone</Label>
          <PhoneInput value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Village hint</Label>
          <Select value={villageId} onValueChange={(v) => v && setVillageId(v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Unknown</SelectItem>
              {villages.map((v) => (
                <SelectItem key={v.id} value={v.id}>
                  {v.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Notes</Label>
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
      </div>
    </EntityDrawer>
  );
}

function ConvertDrawer({
  open,
  onOpenChange,
  enquiry,
  customers,
  catalog,
  fields,
  onConverted,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  enquiry: Enquiry;
  customers: Customer[];
  catalog: ServiceCatalogItem[];
  fields: Field[];
  onConverted: () => void;
}) {
  const [customerId, setCustomerId] = useState(enquiry.customerId ?? customers[0]?.id ?? "");
  const [serviceId, setServiceId] = useState(catalog[0]?.id ?? "");
  const [fieldId, setFieldId] = useState<string>("none");
  const [estimate, setEstimate] = useState("");
  const [preferredDate, setPreferredDate] = useState(enquiry.preferredDate ?? "");
  const [pending, startTransition] = useTransition();
  const [customerFields, setCustomerFields] = useState(fields);

  useEffect(() => {
    if (!customerId) return;
    void fetchFieldsPageAction({ customerId }).then((d) => setCustomerFields(d.fields));
  }, [customerId]);

  return (
    <EntityDrawer
      open={open}
      onOpenChange={onOpenChange}
      title="Convert to service request"
      description="Creates a draft booking pipeline record for Phase 02 scheduling."
      footer={
        <Button
          className="w-full"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await convertEnquiryAction({
                enquiryId: enquiry.id,
                customerId,
                serviceCatalogItemId: serviceId,
                fieldId: fieldId === "none" ? null : fieldId,
                estimatedQuantity: estimate ? Number(estimate) : null,
                preferredDate: preferredDate || null,
              });
              if (!result.ok) {
                toast.error(result.error.message);
                return;
              }
              onConverted();
            })
          }
        >
          Create service request
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label>Customer</Label>
          <Select value={customerId} onValueChange={(v) => v && setCustomerId(v)}>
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
          <Label>Service</Label>
          <Select value={serviceId} onValueChange={(v) => v && setServiceId(v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {catalog.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Field (acres from bigha)</Label>
          <Select value={fieldId} onValueChange={(v) => v && setFieldId(v)}>
            <SelectTrigger>
              <SelectValue placeholder="Optional if estimating acres" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No field — use estimate</SelectItem>
              {customerFields.map((f) => (
                <SelectItem key={f.id} value={f.id}>
                  {f.label ?? "Field"} — {f.areaAcres.toFixed(2)} ac
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Estimated acres (commercial / no field)</Label>
          <Input
            inputMode="decimal"
            value={estimate}
            onChange={(e) => setEstimate(e.target.value)}
            placeholder="e.g. 6"
            className="tabular-nums"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Preferred date</Label>
          <Input type="date" value={preferredDate} onChange={(e) => setPreferredDate(e.target.value)} />
        </div>
      </div>
    </EntityDrawer>
  );
}