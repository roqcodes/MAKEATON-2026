"use client";

import * as React from "react";
import { toast } from "sonner";
import { Save } from "lucide-react";

import { PageHeader } from "@/components/erp/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export default function AdminSettingsPage() {
  const [orgName, setOrgName] = React.useState("Dharti Agri Rentals");
  const [timezone, setTimezone] = React.useState("Asia/Kolkata");
  const [bighaLabel, setBighaLabel] = React.useState("Indore (MP)");
  const [bighaFactor, setBighaFactor] = React.useState("0.625");
  const [gstZeroRated, setGstZeroRated] = React.useState(true);
  const [invoicePrefix, setInvoicePrefix] = React.useState("INV-2026-");

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success("Organization settings saved (demo mode).");
  };

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Organization settings"
        description="Configure timezone, district bigha-to-acre conversion factor, and GST/tax profile."
        crumbs={[{ label: "Administration" }, { label: "Organization settings" }]}
      />

      <div className="flex-1 p-4 md:p-6">
        <form onSubmit={handleSave} className="max-w-2xl space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Locale & Land Units</CardTitle>
              <CardDescription>
                Canonical DB area is always acres; bigha entries snapshot the factor below.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <Label htmlFor="set-org">Organization name</Label>
                  <Input id="set-org" value={orgName} onChange={(e) => setOrgName(e.target.value)} />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="set-tz">Timezone</Label>
                  <Input id="set-tz" value={timezone} onChange={(e) => setTimezone(e.target.value)} />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <Label htmlFor="set-district">Bigha district label</Label>
                  <Input id="set-district" value={bighaLabel} onChange={(e) => setBighaLabel(e.target.value)} />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="set-factor">Bigha → Acre factor</Label>
                  <Input id="set-factor" type="number" step="0.001" value={bighaFactor} onChange={(e) => setBighaFactor(e.target.value)} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Tax & Invoicing Profile</CardTitle>
              <CardDescription>
                Dharti Agri Rentals scenario uses 0% GST on agricultural hire services.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="flex items-center justify-between rounded-md border p-3">
                <div>
                  <p className="text-sm font-medium">Zero-rated farm hire GST (0%)</p>
                  <p className="text-xs text-muted-foreground">
                    Snapshots 0% GST on invoice lines issued for agricultural hire.
                  </p>
                </div>
                <Switch checked={gstZeroRated} onCheckedChange={setGstZeroRated} />
              </div>
              <div className="grid gap-1.5 max-w-xs">
                <Label htmlFor="set-prefix">Invoice prefix</Label>
                <Input id="set-prefix" value={invoicePrefix} onChange={(e) => setInvoicePrefix(e.target.value)} />
              </div>
            </CardContent>
          </Card>

          <Button type="submit">
            <Save className="mr-1.5 size-4" />
            Save settings
          </Button>
        </form>
      </div>
    </div>
  );
}
