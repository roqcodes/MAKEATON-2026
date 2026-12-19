"use client";

import Image from "next/image";
import * as React from "react";
import { Gauge, Grid3X3, List, Plus } from "lucide-react";

import { AssetCard } from "@/components/erp/asset-card";
import { ImagePasteField } from "@/components/erp/image-paste-field";
import { ErpTable } from "@/components/erp/erp-table";
import { FilterActions, FilterBar, FilterField } from "@/components/erp/filter-bar";
import { SearchField } from "@/components/erp/search-field";
import { SearchSelect } from "@/components/erp/search-select";
import { FleetPageShell } from "@/features/fleet/components/fleet-page-shell";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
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
import { Stat, StatStrip } from "@/components/erp/stat";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { CompatibilityMatrix } from "@/features/fleet/components/compatibility-matrix";
import { FleetTabTrigger, FleetTabsList } from "@/features/fleet/components/fleet-tabs";
import {
  AssetStatusBadge,
} from "@/features/fleet/components/fleet-status-card";
import { useFleet } from "@/features/fleet/fleet-store";
import { calculateMaintenanceDue, type Implement, type Machine } from "@/lib/domain/fleet";
import { machineryImageUrlForId } from "@/lib/media/asset-imagery";
import { machineCategories, type AssetStatus, type MachineCategory } from "@/lib/domain/status";
import { registerMachineSchema } from "@/lib/validation/fleet";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS: { value: AssetStatus; label: string }[] = [
  { value: "available", label: "Available" },
  { value: "allocated", label: "Allocated" },
  { value: "in_service", label: "In service" },
  { value: "maintenance", label: "Maintenance" },
  { value: "breakdown", label: "Down" },
];

export default function MachineryPage() {
  const { state, registerMachine, updateHourMeterSnapshot, toggleCompatibility } = useFleet();
  const [registerOpen, setRegisterOpen] = React.useState(false);
  const [meterTarget, setMeterTarget] = React.useState<Machine | null>(null);
  const [meterValue, setMeterValue] = React.useState("");
  const [view, setView] = React.useState<"grid" | "table">("grid");
  const [query, setQuery] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState<MachineCategory | "all">("all");
  const [statusFilter, setStatusFilter] = React.useState<AssetStatus | "all">("all");
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [machinesTab, setMachinesTab] = React.useState("machines");

  const [name, setName] = React.useState("");
  const [category, setCategory] = React.useState<MachineCategory>("tractor");
  const [registrationNo, setRegistrationNo] = React.useState("");
  const [makeModel, setMakeModel] = React.useState("");
  const [yearOfPurchase, setYearOfPurchase] = React.useState("2025");
  const [engineHours, setEngineHours] = React.useState("0");
  const [serviceIntervalHours, setServiceIntervalHours] = React.useState("250");
  const [formError, setFormError] = React.useState<string | null>(null);
  const [imageDataUrl, setImageDataUrl] = React.useState<string | undefined>();

  const filteredMachines = React.useMemo(() => {
    return state.machines.filter((m) => {
      if (categoryFilter !== "all" && m.category !== categoryFilter) return false;
      if (statusFilter !== "all" && m.status !== statusFilter) return false;
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.registrationNo.toLowerCase().includes(q) ||
        m.makeModel.toLowerCase().includes(q)
      );
    });
  }, [state.machines, categoryFilter, statusFilter, query]);

  const detailMachine = selectedId
    ? state.machines.find((m) => m.id === selectedId) ?? null
    : null;

  const handleRegister = async (e: React.FormEvent) => {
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
      imageDataUrl,
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Check machine details.");
      return;
    }
    const ok = await registerMachine(parsed.data);
    if (ok) {
      setName("");
      setRegistrationNo("");
      setMakeModel("");
      setEngineHours("0");
      setImageDataUrl(undefined);
      setFormError(null);
      setRegisterOpen(false);
    }
  };

  const handleMeterSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!meterTarget) return;
    const ok = await updateHourMeterSnapshot(meterTarget.id, Number(meterValue));
    if (ok) setMeterTarget(null);
  };

  const openDetail = (id: string) => setSelectedId(id);

  return (
    <FleetPageShell
      title="Machinery"
      actions={
        <Button variant="harvest" onClick={() => setRegisterOpen(true)}>
          <Plus className="size-4" />
          Register
        </Button>
      }
    >
      <StatStrip>
        <Stat compact icon={Gauge} label="Machines" value={String(state.machines.length)} />
        <Stat
          compact
          label="Available"
          value={String(state.machines.filter((m) => m.status === "available").length)}
          tone="success"
        />
        <Stat
          compact
          label="Down / service"
          value={String(
            state.machines.filter((m) =>
              ["breakdown", "maintenance", "in_service"].includes(m.status),
            ).length,
          )}
          tone={state.machines.some((m) => m.status === "breakdown") ? "danger" : "default"}
        />
        <Stat compact label="Implements" value={String(state.implements.length)} />
      </StatStrip>

      {machinesTab === "machines" ? (
        <FilterBar title="Filters">
            <FilterField label="Search" className="sm:min-w-[12rem] sm:flex-[1.4]">
              <SearchField
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onClear={() => setQuery("")}
                placeholder="Name or registration…"
              />
            </FilterField>
            <FilterField label="Category">
              <SearchSelect
                value={categoryFilter}
                onValueChange={(v) => setCategoryFilter(v as MachineCategory | "all")}
                options={[
                  { value: "all", label: "All categories" },
                  ...machineCategories.map((c) => ({
                    value: c,
                    label: c.replace("_", " "),
                  })),
                ]}
              />
            </FilterField>
            <FilterField label="Status">
              <SearchSelect
                value={statusFilter}
                onValueChange={(v) => setStatusFilter(v as AssetStatus | "all")}
                options={[{ value: "all", label: "Any status" }, ...STATUS_OPTIONS]}
              />
            </FilterField>
            <FilterActions>
              <div className="flex items-center gap-1 rounded-xl border border-border/60 bg-background p-1">
                <Button
                  type="button"
                  size="icon-sm"
                  variant={view === "grid" ? "secondary" : "ghost"}
                  aria-label="Grid view"
                  onClick={() => setView("grid")}
                >
                  <Grid3X3 className="size-4" />
                </Button>
                <Button
                  type="button"
                  size="icon-sm"
                  variant={view === "table" ? "secondary" : "ghost"}
                  aria-label="Table view"
                  onClick={() => setView("table")}
                >
                  <List className="size-4" />
                </Button>
              </div>
            </FilterActions>
          </FilterBar>
      ) : null}

      <Tabs value={machinesTab} onValueChange={(v) => v && setMachinesTab(v)} className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <FleetTabsList>
            <FleetTabTrigger value="machines">Machines ({state.machines.length})</FleetTabTrigger>
            <FleetTabTrigger value="implements">
              Implements ({state.implements.length})
            </FleetTabTrigger>
            <FleetTabTrigger value="compatibility">Pairing</FleetTabTrigger>
          </FleetTabsList>
        </div>

        <TabsContent value="machines" className="mt-0 data-[state=inactive]:hidden">
          {view === "grid" ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
                {filteredMachines.map((m) => {
                  const due = calculateMaintenanceDue(
                    m.engineHours,
                    m.lastServiceEngineHours,
                    m.serviceIntervalHours,
                  );
                  return (
                    <AssetCard
                      key={m.id}
                      id={m.id}
                      name={m.name}
                      subtitle={`${m.makeModel} · ${m.registrationNo}`}
                      imageSrc={machineryImageUrlForId(m.category, m.id, m.imageDataUrl)}
                      status={m.status}
                      metricLabel={due.isDue ? "Service" : "Hours"}
                      metricValue={due.isDue ? `+${due.overdueBy}h` : `${m.engineHours}h`}
                      selected={detailMachine?.id === m.id}
                      onSelect={() => openDetail(m.id)}
                      size="compact"
                    />
                  );
                })}
              </div>
            ) : (
              <ErpTable>
                <MachinesTable
                  machines={filteredMachines}
                  selectedId={detailMachine?.id}
                  onSelect={openDetail}
                  onMeter={(m) => {
                    setMeterTarget(m);
                    setMeterValue(String(m.engineHours));
                  }}
                />
              </ErpTable>
            )}
        </TabsContent>

        <TabsContent value="implements" className="mt-0 data-[state=inactive]:hidden">
          <ImplementsTable implementsList={state.implements} />
        </TabsContent>

        <TabsContent value="compatibility" className="mt-0 data-[state=inactive]:hidden">
          <CompatibilityMatrix
            machines={state.machines}
            implementsList={state.implements}
            matrix={state.compatibility}
            onToggle={toggleCompatibility}
          />
        </TabsContent>
      </Tabs>

      <RegisterDialog
        open={registerOpen}
        onOpenChange={setRegisterOpen}
        name={name}
        setName={setName}
        category={category}
        setCategory={setCategory}
        registrationNo={registrationNo}
        setRegistrationNo={setRegistrationNo}
        makeModel={makeModel}
        setMakeModel={setMakeModel}
        yearOfPurchase={yearOfPurchase}
        setYearOfPurchase={setYearOfPurchase}
        engineHours={engineHours}
        setEngineHours={setEngineHours}
        serviceIntervalHours={serviceIntervalHours}
        setServiceIntervalHours={setServiceIntervalHours}
        imageDataUrl={imageDataUrl}
        setImageDataUrl={setImageDataUrl}
        formError={formError}
        onSubmit={handleRegister}
      />

      <Dialog open={!!detailMachine} onOpenChange={(open) => !open && setSelectedId(null)}>
        <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-md">
          <DialogHeader className="sr-only">
            <DialogTitle>{detailMachine?.name ?? "Machine"}</DialogTitle>
          </DialogHeader>
          {detailMachine ? (
            <MachineDetail
              machine={detailMachine}
              onUpdateMeter={() => {
                setMeterTarget(detailMachine);
                setMeterValue(String(detailMachine.engineHours));
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={!!meterTarget} onOpenChange={(open) => !open && setMeterTarget(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Hour meter</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleMeterSave} className="grid gap-4 py-2">
            <p className="text-sm text-muted-foreground">{meterTarget?.name}</p>
            <div className="grid gap-1.5">
              <Label htmlFor="meter-val">Engine hours</Label>
              <Input
                id="meter-val"
                type="number"
                min={meterTarget?.engineHours ?? 0}
                step="0.5"
                value={meterValue}
                onChange={(e) => setMeterValue(e.target.value)}
                className="rounded-xl"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setMeterTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="harvest">
                Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </FleetPageShell>
  );
}

function MachineDetail({
  machine,
  onUpdateMeter,
}: {
  machine: Machine;
  onUpdateMeter: () => void;
}) {
  const due = calculateMaintenanceDue(
    machine.engineHours,
    machine.lastServiceEngineHours,
    machine.serviceIntervalHours,
  );
  const progress = Math.min(
    100,
    Math.round(
      ((machine.engineHours - machine.lastServiceEngineHours) / machine.serviceIntervalHours) * 100,
    ),
  );

  return (
    <div className="flex min-h-0 flex-col">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-background">
        <Image
          src={machineryImageUrlForId(machine.category, machine.id, machine.imageDataUrl)}
          alt=""
          fill
          className="object-cover"
          sizes="(max-width: 512px) 100vw, 400px"
        />
      </div>
      <div className="flex flex-1 flex-col gap-4 p-4">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h2 className="font-display text-lg font-semibold tracking-tight">{machine.name}</h2>
            <AssetStatusBadge status={machine.status} />
          </div>
          <p className="mt-1 font-mono text-xs text-muted-foreground">{machine.registrationNo}</p>
          <p className="text-sm text-muted-foreground">
            {machine.makeModel} · {machine.yearOfPurchase}
          </p>
        </div>
        <div>
          <div className="mb-1 flex justify-between text-xs">
            <span className="text-muted-foreground">Service interval</span>
            <span className="tabular-nums font-medium">
              {due.isDue ? `Due +${due.overdueBy}h` : `${due.hoursRemaining}h left`}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div
              className={cn(
                "h-full rounded-full transition-all",
                due.isDue ? "bg-destructive" : "bg-primary",
              )}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl border border-border/60 bg-canvas px-3 py-2 shadow-soft">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Hours</p>
            <p className="tabular-nums text-lg font-semibold">{machine.engineHours}</p>
          </div>
          <div className="rounded-xl border border-border/60 bg-canvas px-3 py-2 shadow-soft">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Category</p>
            <p className="capitalize font-medium">{machine.category.replace("_", " ")}</p>
          </div>
        </div>
        <Button type="button" variant="outline" className="mt-auto w-full rounded-xl" onClick={onUpdateMeter}>
          <Gauge className="size-4" />
          Update meter
        </Button>
      </div>
    </div>
  );
}

function MachinesTable({
  machines,
  selectedId,
  onSelect,
  onMeter,
}: {
  machines: Machine[];
  selectedId?: string;
  onSelect: (id: string) => void;
  onMeter: (m: Machine) => void;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Machine</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Hours</TableHead>
          <TableHead className="text-right">Action</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {machines.map((m) => {
          const due = calculateMaintenanceDue(
            m.engineHours,
            m.lastServiceEngineHours,
            m.serviceIntervalHours,
          );
          return (
            <TableRow
              key={m.id}
              data-state={selectedId === m.id ? "selected" : undefined}
              className="cursor-pointer"
              onClick={() => onSelect(m.id)}
            >
              <TableCell>
                <p className="font-medium">{m.name}</p>
                <p className="font-mono text-[11px] text-muted-foreground">{m.registrationNo}</p>
              </TableCell>
              <TableCell>
                <AssetStatusBadge status={m.status} />
              </TableCell>
              <TableCell className="tabular-nums text-right">
                {m.engineHours}
                {due.isDue ? (
                  <span className="ml-1 text-xs text-destructive">due</span>
                ) : null}
              </TableCell>
              <TableCell className="text-right">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={(e) => {
                    e.stopPropagation();
                    onMeter(m);
                  }}
                >
                  Meter
                </Button>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

function ImplementsTable({
  implementsList,
}: {
  implementsList: Implement[];
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Implement</TableHead>
          <TableHead>Category</TableHead>
          <TableHead>Reg</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {implementsList.map((imp) => (
          <TableRow key={imp.id}>
            <TableCell className="font-medium">{imp.name}</TableCell>
            <TableCell className="capitalize text-muted-foreground">
              {imp.category.replace("_", " ")}
            </TableCell>
            <TableCell className="font-mono text-xs">{imp.registrationNo}</TableCell>
            <TableCell>
              <AssetStatusBadge status={imp.status} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function RegisterDialog({
  open,
  onOpenChange,
  onSubmit,
  formError,
  name,
  setName,
  category,
  setCategory,
  registrationNo,
  setRegistrationNo,
  makeModel,
  setMakeModel,
  yearOfPurchase,
  setYearOfPurchase,
  engineHours,
  setEngineHours,
  serviceIntervalHours,
  setServiceIntervalHours,
  imageDataUrl,
  setImageDataUrl,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onSubmit: (e: React.FormEvent) => void;
  formError: string | null;
  name: string;
  setName: (v: string) => void;
  category: MachineCategory;
  setCategory: (v: MachineCategory) => void;
  registrationNo: string;
  setRegistrationNo: (v: string) => void;
  makeModel: string;
  setMakeModel: (v: string) => void;
  yearOfPurchase: string;
  setYearOfPurchase: (v: string) => void;
  engineHours: string;
  setEngineHours: (v: string) => void;
  serviceIntervalHours: string;
  setServiceIntervalHours: (v: string) => void;
  imageDataUrl?: string;
  setImageDataUrl: (v: string | undefined) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Register machine</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="grid gap-4 py-2">
          {formError ? (
            <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {formError}
            </p>
          ) : null}
          <ImagePasteField
            label="Machine photo"
            value={imageDataUrl}
            onChange={setImageDataUrl}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="m-name">Name</Label>
              <Input id="m-name" value={name} onChange={(e) => setName(e.target.value)} className="rounded-xl" />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="m-cat">Category</Label>
              <Select value={category} onValueChange={(v) => v && setCategory(v as MachineCategory)}>
                <SelectTrigger id="m-cat" className="rounded-xl">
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
              <Label htmlFor="m-reg">Registration</Label>
              <Input
                id="m-reg"
                value={registrationNo}
                onChange={(e) => setRegistrationNo(e.target.value)}
                className="rounded-xl font-mono text-sm"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="m-model">Make / model</Label>
              <Input
                id="m-model"
                value={makeModel}
                onChange={(e) => setMakeModel(e.target.value)}
                className="rounded-xl"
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
                className="rounded-xl"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="m-hrs">Hours</Label>
              <Input
                id="m-hrs"
                type="number"
                min={0}
                value={engineHours}
                onChange={(e) => setEngineHours(e.target.value)}
                className="rounded-xl"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="m-int">Interval</Label>
              <Input
                id="m-int"
                type="number"
                min={10}
                value={serviceIntervalHours}
                onChange={(e) => setServiceIntervalHours(e.target.value)}
                className="rounded-xl"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="harvest">
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}