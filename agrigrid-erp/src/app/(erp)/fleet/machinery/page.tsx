"use client";

import * as React from "react";
import { Gauge, Plus } from "lucide-react";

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
import { CompatibilityMatrix } from "@/features/fleet/components/compatibility-matrix";
import {
  AssetStatusBadge,
  FleetStatusCard,
} from "@/features/fleet/components/fleet-status-card";
import { useFleet } from "@/features/fleet/fleet-store";
import { calculateMaintenanceDue, type Machine } from "@/lib/domain/fleet";
import { machineCategories, type MachineCategory } from "@/lib/domain/status";
import { registerMachineSchema } from "@/lib/validation/fleet";

export default function MachineryPage() {
  const { state, registerMachine, updateHourMeterSnapshot, toggleCompatibility } = useFleet();
  const [registerOpen, setRegisterOpen] = React.useState(false);
  const [meterTarget, setMeterTarget] = React.useState<Machine | null>(null);
  const [meterValue, setMeterValue] = React.useState("");

  // Register form state
  const [name, setName] = React.useState("");
  const [category, setCategory] = React.useState<MachineCategory>("tractor");
  const [registrationNo, setRegistrationNo] = React.useState("");
  const [makeModel, setMakeModel] = React.useState("");
  const [yearOfPurchase, setYearOfPurchase] = React.useState("2025");
  const [engineHours, setEngineHours] = React.useState("0");
  const [serviceIntervalHours, setServiceIntervalHours] = React.useState("250");
  const [formError, setFormError] = React.useState<string | null>(null);

  const tractors = state.machines.filter((m) => m.category === "tractor").length;
  const combines = state.machines.filter((m) => m.category === "combine").length;
  const reapers = state.machines.filter((m) => m.category === "straw_reaper").length;
  const seedDrills = state.implements.filter((i) => i.category === "seed_drill").length;
  const downCount = state.machines.filter((m) => m.status === "breakdown").length;

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = registerMachineSchema.safeParse({
      name,
      category,
      registrationNo,
      makeModel,
      yearOfPurchase: Number(yearOfPurchase),
      engineHours: Number(engineHours),
      serviceIntervalHours: Number(serviceIntervalHours),
      status: "available",
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Check machine details.");
      return;
    }
    const ok = registerMachine(parsed.data);
    if (ok) {
      setName("");
      setRegistrationNo("");
      setMakeModel("");
      setEngineHours("0");
      setFormError(null);
      setRegisterOpen(false);
    }
  };

  const handleMeterSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!meterTarget) return;
    const ok = updateHourMeterSnapshot(meterTarget.id, Number(meterValue));
    if (ok) setMeterTarget(null);
  };

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Machinery & implements"
        description="Register machines, track latest hour-meter snapshots, manage implements, and enforce the tractor–implement compatibility matrix."
        crumbs={[
          { label: "Operations", href: "/overview" },
          { label: "Fleet & assets" },
          { label: "Machinery & implements" },
        ]}
        actions={
          <Button onClick={() => setRegisterOpen(true)}>
            <Plus className="mr-1.5 size-4" />
            Register machine
          </Button>
        }
      />

      <div className="flex-1 space-y-6 p-4 md:p-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <FleetStatusCard label="Tractors" count={tractors} subtitle="Dharti spec: 8" />
          <FleetStatusCard label="Seed drills" count={seedDrills} subtitle="Dharti spec: 5" />
          <FleetStatusCard label="Combines" count={combines} subtitle="Dharti spec: 2" />
          <FleetStatusCard label="Straw reapers" count={reapers} subtitle="Dharti spec: 2" />
          <FleetStatusCard
            label="Down / breakdown"
            count={downCount}
            subtitle="Locked from bookings"
            tone={downCount > 0 ? "danger" : "success"}
          />
        </div>

        <Tabs defaultValue="machines" className="space-y-4">
          <TabsList>
            <TabsTrigger value="machines">Machines ({state.machines.length})</TabsTrigger>
            <TabsTrigger value="implements">Implements ({state.implements.length})</TabsTrigger>
            <TabsTrigger value="compatibility">Compatibility matrix</TabsTrigger>
          </TabsList>

          <TabsContent value="machines">
            <div className="overflow-x-auto rounded-lg border bg-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Machine</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Reg no</TableHead>
                    <TableHead>Make / Model</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Hour meter</TableHead>
                    <TableHead>Service status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.machines.map((m) => {
                    const due = calculateMaintenanceDue(
                      m.engineHours,
                      m.lastServiceEngineHours,
                      m.serviceIntervalHours,
                    );
                    return (
                      <TableRow key={m.id}>
                        <TableCell className="font-medium">{m.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize">
                            {m.category.replace("_", " ")}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono text-xs">{m.registrationNo}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {m.makeModel} ({m.yearOfPurchase})
                        </TableCell>
                        <TableCell>
                          <AssetStatusBadge status={m.status} />
                        </TableCell>
                        <TableCell className="tabular-nums text-right font-semibold">
                          {m.engineHours} hrs
                        </TableCell>
                        <TableCell>
                          {due.isDue ? (
                            <Badge
                              variant="outline"
                              className="border-destructive/30 bg-destructive/10 text-destructive"
                            >
                              Due (+{due.overdueBy} h)
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              Next in {due.hoursRemaining} h
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setMeterTarget(m);
                              setMeterValue(String(m.engineHours));
                            }}
                          >
                            <Gauge className="mr-1.5 size-3.5" />
                            Update meter
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          <TabsContent value="implements">
            <div className="overflow-x-auto rounded-lg border bg-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Implement</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Code / Reg</TableHead>
                    <TableHead>Make / Model</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.implements.map((imp) => (
                    <TableRow key={imp.id}>
                      <TableCell className="font-medium">{imp.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">
                          {imp.category.replace("_", " ")}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs">{imp.registrationNo}</TableCell>
                      <TableCell className="text-muted-foreground">{imp.makeModel}</TableCell>
                      <TableCell>
                        <AssetStatusBadge status={imp.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          <TabsContent value="compatibility">
            <CompatibilityMatrix
              machines={state.machines}
              implementsList={state.implements}
              matrix={state.compatibility}
              onToggle={toggleCompatibility}
            />
          </TabsContent>
        </Tabs>
      </div>

      {/* Register Machine Dialog */}
      <Dialog open={registerOpen} onOpenChange={setRegisterOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Register Machine</DialogTitle>
            <DialogDescription>
              Add a tractor, combine harvester, or straw reaper to the Dharti fleet registry.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRegister} className="grid gap-4 py-2">
            {formError ? (
              <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {formError}
              </p>
            ) : null}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="m-name">Machine name</Label>
                <Input
                  id="m-name"
                  placeholder="e.g. Tractor T-09"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="m-cat">Category</Label>
                <Select
                  value={category}
                  onValueChange={(v) => v && setCategory(v as MachineCategory)}
                >
                  <SelectTrigger id="m-cat">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {machineCategories.map((c) => (
                      <SelectItem key={c} value={c} className="capitalize">
                        {c.replace("_", " ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="m-reg">Registration no</Label>
                <Input
                  id="m-reg"
                  placeholder="MP-09-TR-1009"
                  value={registrationNo}
                  onChange={(e) => setRegistrationNo(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="m-model">Make / model</Label>
                <Input
                  id="m-model"
                  placeholder="Mahindra 575 DI"
                  value={makeModel}
                  onChange={(e) => setMakeModel(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="grid gap-1.5">
                <Label htmlFor="m-year">Year</Label>
                <Input
                  id="m-year"
                  type="number"
                  value={yearOfPurchase}
                  onChange={(e) => setYearOfPurchase(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="m-hrs">Current hrs</Label>
                <Input
                  id="m-hrs"
                  type="number"
                  min={0}
                  value={engineHours}
                  onChange={(e) => setEngineHours(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="m-int">Service interval</Label>
                <Input
                  id="m-int"
                  type="number"
                  min={10}
                  value={serviceIntervalHours}
                  onChange={(e) => setServiceIntervalHours(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRegisterOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save machine</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Update Hour Meter Snapshot Dialog */}
      <Dialog open={!!meterTarget} onOpenChange={(open) => !open && setMeterTarget(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Update Hour Meter Snapshot</DialogTitle>
            <DialogDescription>
              {meterTarget?.name} — current reading: {meterTarget?.engineHours} hrs. Aligns with
              Phase 03 `meter_readings`.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleMeterSave} className="grid gap-4 py-2">
            <div className="grid gap-1.5">
              <Label htmlFor="meter-val">Latest engine hours</Label>
              <Input
                id="meter-val"
                type="number"
                min={meterTarget?.engineHours ?? 0}
                step="0.5"
                value={meterValue}
                onChange={(e) => setMeterValue(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setMeterTarget(null)}>
                Cancel
              </Button>
              <Button type="submit">Update snapshot</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
