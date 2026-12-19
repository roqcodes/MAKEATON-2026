"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import { DispatchBookings } from "@/app/(erp)/bookings/dispatch-bookings";
import { ErpTable } from "@/components/erp/erp-table";
import { EmptyState } from "@/components/erp/empty-state";
import { PageHeader } from "@/components/erp/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { createRecordedBookingAction } from "@/features/bookings/actions";
import type { BookingFormOptions, RecordedBooking } from "@/lib/services/bookings";

const CHANNELS = [
  { value: "phone", label: "Phone" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "walk_in", label: "Walk-in" },
  { value: "mobile", label: "Mobile app" },
] as const;

function inr(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function BookingsScreen({
  recorded,
  options,
}: {
  recorded: RecordedBooking[];
  options: BookingFormOptions;
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const firstCustomerId = options.customers[0]?.id ?? "";
  const firstField = options.fields.find((f) => f.customerId === firstCustomerId);
  const [customerId, setCustomerId] = React.useState(firstCustomerId);
  const [fieldId, setFieldId] = React.useState(firstField?.id ?? "");
  const [serviceId, setServiceId] = React.useState(options.services[0]?.id ?? "");
  const [quantity, setQuantity] = React.useState(firstField ? String(firstField.areaAcres) : "");
  const [channel, setChannel] = React.useState<(typeof CHANNELS)[number]["value"]>("phone");

  const farmerFields = options.fields.filter((f) => f.customerId === customerId);
  const selectedField = farmerFields.find((f) => f.id === fieldId) ?? farmerFields[0];
  const selectedService = options.services.find((s) => s.id === serviceId);

  function selectCustomer(id: string) {
    setCustomerId(id);
    const next = options.fields.filter((f) => f.customerId === id);
    setFieldId(next[0]?.id ?? "");
    if (next[0]) setQuantity(String(next[0].areaAcres));
  }

  const estimate =
    selectedService && Number(quantity) > 0
      ? selectedService.defaultRateInr * Number(quantity)
      : null;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    const result = await createRecordedBookingAction({
      customerId,
      fieldId: selectedField?.id ?? "",
      serviceCatalogItemId: serviceId,
      estimatedQuantity: Number(quantity),
      channel,
    });
    setPending(false);
    if (!result.ok) {
      toast.error(result.error.message);
      return;
    }
    toast.success(`Saved ${result.data.bookingNo}`);
    setOpen(false);
    router.refresh();
  }

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Bookings"
        description="Record a farmer, field, and service. Quoted bookings stay on the organization record."
        crumbs={[{ label: "Bookings", href: "/bookings" }]}
        actions={
          <Button onClick={() => setOpen(true)} disabled={options.customers.length === 0}>
            <Plus className="mr-1.5 size-4" />
            Record booking
          </Button>
        }
      />

      <div className="erp-page-body">
        <Tabs defaultValue="recorded" className="space-y-4">
          <TabsList>
            <TabsTrigger value="recorded">Recorded ({recorded.length})</TabsTrigger>
            <TabsTrigger value="dispatch">Dispatch session</TabsTrigger>
          </TabsList>

          <TabsContent value="recorded">
            {recorded.length === 0 ? (
              <EmptyState
                title="No recorded bookings"
                description="Register a farmer and a field, then record the service they need."
                action={{ label: "Record booking", onClick: () => setOpen(true) }}
              />
            ) : (
              <ErpTable>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Booking</TableHead>
                      <TableHead>Farmer</TableHead>
                      <TableHead>Field</TableHead>
                      <TableHead>Service</TableHead>
                      <TableHead className="text-right">Estimate</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recorded.map((row) => {
                      const qty = row.estimatedQuantity ?? 0;
                      return (
                        <TableRow key={row.id}>
                          <TableCell className="font-medium">{row.bookingNo}</TableCell>
                          <TableCell>{row.customerName}</TableCell>
                          <TableCell>
                            {row.fieldLabel}
                            {row.villageName ? (
                              <span className="block text-xs text-muted-foreground">{row.villageName}</span>
                            ) : null}
                          </TableCell>
                          <TableCell>{row.serviceName}</TableCell>
                          <TableCell className="text-right tabular-nums">
                            {inr(row.agreedRateInr)}
                            <span className="block text-xs text-muted-foreground">
                              {qty} {row.pricingUnit}
                            </span>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{row.status}</Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </ErpTable>
            )}
          </TabsContent>

          <TabsContent value="dispatch" className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Queue order, Hindi confirmation text, and assignment conflict checks for this browser session.
              Recorded bookings above are the organization record.
            </p>
            <DispatchBookings embedded />
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record booking</DialogTitle>
          </DialogHeader>
          <form className="space-y-4" onSubmit={onSubmit}>
            <div className="space-y-2">
              <Label>Farmer</Label>
              <Select value={customerId} onValueChange={(v) => v && selectCustomer(v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select farmer" />
                </SelectTrigger>
                <SelectContent>
                  {options.customers.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.displayName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Field</Label>
              <Select
                value={selectedField?.id ?? ""}
                onValueChange={(v) => {
                  if (!v) return;
                  setFieldId(v);
                  const field = farmerFields.find((f) => f.id === v);
                  if (field) setQuantity(String(field.areaAcres));
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select field" />
                </SelectTrigger>
                <SelectContent>
                  {farmerFields.map((f) => (
                    <SelectItem key={f.id} value={f.id}>
                      {f.label} · {f.areaAcres} acres
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {farmerFields.length === 0 ? (
                <p className="text-xs text-muted-foreground">Add a field for this farmer before booking.</p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label>Service</Label>
              <Select value={serviceId} onValueChange={(v) => v && setServiceId(v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select service" />
                </SelectTrigger>
                <SelectContent>
                  {options.services.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name} · {inr(s.defaultRateInr)} / {s.defaultUnit}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="qty">Quantity</Label>
                <Input
                  id="qty"
                  inputMode="decimal"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Channel</Label>
                <Select
                  value={channel}
                  onValueChange={(v) =>
                    v && setChannel(v as (typeof CHANNELS)[number]["value"])
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CHANNELS.map((c) => (
                      <SelectItem key={c.value} value={c.value}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              Catalogue estimate{" "}
              <span className="font-medium text-foreground">{estimate == null ? "—" : inr(estimate)}</span>
              . A farmer-group rate replaces the catalogue rate when one is active.
            </p>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={pending || !selectedField || !serviceId}>
                {pending ? "Saving…" : "Save booking"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
