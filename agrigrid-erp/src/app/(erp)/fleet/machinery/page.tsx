"use client";

import Image from "next/image";
import * as React from "react";
import { Gauge, Grid3X3, List, Pencil, Plus } from "lucide-react";

import { AssetCard } from "@/components/erp/asset-card";
import { ImageUrlField } from "@/components/erp/image-url-field";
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
import {
  implementCategories,
  registerImplementSchema,
  registerMachineSchema,
  updateImplementSchema,
  updateMachineSchema,
  type ImplementCategory,
} from "@/lib/validation/fleet";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS: { value: AssetStatus; label: string }[] = [
  { value: "available", label: "Available" },
  { value: "allocated", label: "Allocated" },
  { value: "in_service", label: "In service" },
  { value: "maintenance", label: "Maintenance" },
  { value: "breakdown", label: "Down" },
  { value: "retired", label: "Retired" },
];

export default function MachineryPage() {
  const {
    state,
    registerMachine,
    updateMachine,
    registerImplement,
    updateImplement,
    updateHourMeterSnapshot,
    toggleCompatibility,
  } = useFleet();
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingMachine, setEditingMachine] = React.useState<Machine | null>(null);
  const [impFormOpen, setImpFormOpen] = React.useState(false);
  const [editingImplement, setEditingImplement] = React.useState<Implement | null>(null);
  const [impName, setImpName] = React.useState("");
  const [impCategory, setImpCategory] = React.useState<ImplementCategory>("seed_drill");
  const [impRegNo, setImpRegNo] = React.useState("");
  const [impMakeModel, setImpMakeModel] = React.useState("");
  const [impStatus, setImpStatus] = React.useState<AssetStatus>("available");
  const [impError, setImpError] = React.useState<string | null>(null);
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
  const [listRateInr, setListRateInr] = React.useState("0");
  const [pricingUnit, setPricingUnit] = React.useState<"hour" | "acre" | "day" | "fixed">("hour");
  const [status, setStatus] = React.useState<AssetStatus>("available");
  const [formError, setFormError] = React.useState<string | null>(null);
  const [imageUrl, setImageUrl] = React.useState("");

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

  const openRegister = () => {
    setEditingMachine(null);
    setName("");
    setCategory("tractor");
    setRegistrationNo("");
    setMakeModel("");
    setYearOfPurchase("2025");
    setEngineHours("0");
    setServiceIntervalHours("250");
    setListRateInr("0");
    setPricingUnit("hour");
    setStatus("available");
    setImageUrl("");
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (m: Machine) => {
    setSelectedId(null);
    setEditingMachine(m);
    setName(m.name);
    setCategory(m.category);
    setRegistrationNo(m.registrationNo);
    setMakeModel(m.makeModel);
    setYearOfPurchase(String(m.yearOfPurchase));
    setEngineHours(String(m.engineHours));
    setServiceIntervalHours(String(m.serviceIntervalHours));
    setListRateInr(String(m.listRateInr ?? 0));
    setPricingUnit(m.pricingUnit ?? "hour");
    setStatus(m.status);
    setImageUrl(m.imageUrl ?? "");
    setFormError(null);
    setFormOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingMachine) {
      const parsed = updateMachineSchema.safeParse({
        machineId: editingMachine.id,
        name,
        category,
        registrationNo,
        makeModel,
        yearOfPurchase: Number(yearOfPurchase),
        status,
        engineHours: Number(engineHours),
        serviceIntervalHours: Number(serviceIntervalHours),
        listRateInr: Number(listRateInr),
        pricingUnit,
        imageUrl,
      });
      if (!parsed.success) {
        setFormError(parsed.error.issues[0]?.message ?? "Check machine details.");
        return;
      }
      const ok = await updateMachine(parsed.data);
      if (ok) {
        setFormError(null);
        setEditingMachine(null);
        setFormOpen(false);
      }
      return;
    }

    const parsed = registerMachineSchema.safeParse({
      name,
      category,
      registrationNo,
      makeModel,
      yearOfPurchase: Number(yearOfPurchase),
      engineHours: Number(engineHours),
      serviceIntervalHours: Number(serviceIntervalHours),
      listRateInr: Number(listRateInr),
      pricingUnit,
      status: "available",
      imageUrl: imageUrl || undefined,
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
      setImageUrl("");
      setFormError(null);
      setFormOpen(false);
    }
  };

  const openAddImplement = () => {
    setEditingImplement(null);
    setImpName("");
    setImpCategory("seed_drill");
    setImpRegNo("");
    setImpMakeModel("");
    setImpStatus("available");
    setImpError(null);
    setImpFormOpen(true);
  };

  const openEditImplement = (imp: Implement) => {
    setEditingImplement(imp);
    setImpName(imp.name);
    setImpCategory(imp.category);
    setImpRegNo(imp.registrationNo);
    setImpMakeModel(imp.makeModel);
    setImpStatus(imp.status);
    setImpError(null);
    setImpFormOpen(true);
  };

  const handleImplementSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingImplement) {
      const parsed = updateImplementSchema.safeParse({
        implementId: editingImplement.id,
        name: impName,
        category: impCategory,
        registrationNo: impRegNo,
        makeModel: impMakeModel,
        status: impStatus,
      });
      if (!parsed.success) {
        setImpError(parsed.error.issues[0]?.message ?? "Check implement details.");
        return;
      }
      const ok = await updateImplement(parsed.data);
      if (ok) {
        setImpError(null);
        setEditingImplement(null);
        setImpFormOpen(false);
      }
      return;
    }
    const parsed = registerImplementSchema.safeParse({
      name: impName,
      category: impCategory,
      registrationNo: impRegNo,
      makeModel: impMakeModel,
      status: impStatus,
    });
    if (!parsed.success) {
      setImpError(parsed.error.issues[0]?.message ?? "Check implement details.");
      return;
    }
    const ok = await registerImplement(parsed.data);
    if (ok) {
      setImpError(null);
      setImpFormOpen(false);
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
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={openAddImplement}>
            <Plus className="size-4" />
            Add implement
          </Button>
          <Button variant="harvest" onClick={openRegister}>
            <Plus className="size-4" />
            Register
          </Button>
        </div>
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
              <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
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
                      imageSrc={machineryImageUrlForId(m.category, m.id, m.imageDataUrl, m.imageUrl)}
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
                  onEdit={openEdit}
                  onMeter={(m) => {
                    setMeterTarget(m);
                    setMeterValue(String(m.engineHours));
                  }}
                />
              </ErpTable>
            )}
        </TabsContent>

        <TabsContent value="implements" className="mt-0 space-y-3 data-[state=inactive]:hidden">
          <ErpTable>
            <ImplementsTable implementsList={state.implements} onEdit={openEditImplement} />
          </ErpTable>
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

      <MachineFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditingMachine(null);
        }}
        mode={editingMachine ? "edit" : "register"}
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
        listRateInr={listRateInr}
        setListRateInr={setListRateInr}
        pricingUnit={pricingUnit}
        setPricingUnit={setPricingUnit}
        status={status}
        setStatus={setStatus}
        imageUrl={imageUrl}
        setImageUrl={setImageUrl}
        formError={formError}
        onSubmit={handleFormSubmit}
      />

      <ImplementFormDialog
        open={impFormOpen}
        onOpenChange={(open) => {
          setImpFormOpen(open);
          if (!open) setEditingImplement(null);
        }}
        mode={editingImplement ? "edit" : "register"}
        name={impName}
        setName={setImpName}
        category={impCategory}
        setCategory={setImpCategory}
        registrationNo={impRegNo}
        setRegistrationNo={setImpRegNo}
        makeModel={impMakeModel}
        setMakeModel={setImpMakeModel}
        status={impStatus}
        setStatus={setImpStatus}
        formError={impError}
        onSubmit={handleImplementSubmit}
      />

      <Dialog open={!!detailMachine} onOpenChange={(open) => !open && setSelectedId(null)}>
        <DialogContent className="gap-0 overflow-y-auto p-0 sm:max-w-md">
          <DialogHeader className="sr-only">
            <DialogTitle>{detailMachine?.name ?? "Machine"}</DialogTitle>
          </DialogHeader>
          {detailMachine ? (
            <MachineDetail
              machine={detailMachine}
              onEdit={() => openEdit(detailMachine)}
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
  onEdit,
  onUpdateMeter,
}: {
  machine: Machine;
  onEdit: () => void;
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
          src={machineryImageUrlForId(machine.category, machine.id, machine.imageDataUrl, machine.imageUrl)}
          alt=""
          fill
          unoptimized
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
        <div className="grid grid-cols-3 gap-2 text-sm">
          <div className="rounded-xl border border-border/60 bg-canvas px-3 py-2 shadow-soft">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Hours</p>
            <p className="tabular-nums text-lg font-semibold">{machine.engineHours}</p>
          </div>
          <div className="rounded-xl border border-border/60 bg-canvas px-3 py-2 shadow-soft">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Rate</p>
            <p className="tabular-nums text-sm font-semibold">
              ₹{machine.listRateInr ?? 0}/{machine.pricingUnit ?? "hour"}
            </p>
          </div>
          <div className="rounded-xl border border-border/60 bg-canvas px-3 py-2 shadow-soft">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Category</p>
            <p className="capitalize font-medium">{machine.category.replace("_", " ")}</p>
          </div>
        </div>
        <div className="mt-auto grid grid-cols-2 gap-2">
          <Button type="button" variant="outline" className="w-full rounded-xl" onClick={onEdit}>
            <Pencil className="size-4" />
            Edit
          </Button>
          <Button type="button" variant="outline" className="w-full rounded-xl" onClick={onUpdateMeter}>
            <Gauge className="size-4" />
            Update meter
          </Button>
        </div>
      </div>
    </div>
  );
}

function MachinesTable({
  machines,
  selectedId,
  onSelect,
  onEdit,
  onMeter,
}: {
  machines: Machine[];
  selectedId?: string;
  onSelect: (id: string) => void;
  onEdit: (m: Machine) => void;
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
                <div className="inline-flex items-center gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEdit(m);
                    }}
                  >
                    Edit
                  </Button>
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
                </div>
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
  onEdit,
}: {
  implementsList: Implement[];
  onEdit: (imp: Implement) => void;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Implement</TableHead>
          <TableHead>Category</TableHead>
          <TableHead>Reg</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Action</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {implementsList.map((imp) => (
          <TableRow key={imp.id}>
            <TableCell>
              <p className="font-medium">{imp.name}</p>
              <p className="text-xs text-muted-foreground">{imp.makeModel}</p>
            </TableCell>
            <TableCell className="capitalize text-muted-foreground">
              {imp.category.replace("_", " ")}
            </TableCell>
            <TableCell className="font-mono text-xs">{imp.registrationNo}</TableCell>
            <TableCell>
              <AssetStatusBadge status={imp.status} />
            </TableCell>
            <TableCell className="text-right">
              <Button type="button" size="sm" variant="ghost" onClick={() => onEdit(imp)}>
                Edit
              </Button>
            </TableCell>
          </TableRow>
        ))}
        {implementsList.length === 0 ? (
          <TableRow>
            <TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
              No implements yet. Add a seed drill, rotavator, or trolley to pair with tractors.
            </TableCell>
          </TableRow>
        ) : null}
      </TableBody>
    </Table>
  );
}

function ImplementFormDialog({
  open,
  onOpenChange,
  mode,
  name,
  setName,
  category,
  setCategory,
  registrationNo,
  setRegistrationNo,
  makeModel,
  setMakeModel,
  status,
  setStatus,
  formError,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  mode: "register" | "edit";
  name: string;
  setName: (v: string) => void;
  category: ImplementCategory;
  setCategory: (v: ImplementCategory) => void;
  registrationNo: string;
  setRegistrationNo: (v: string) => void;
  makeModel: string;
  setMakeModel: (v: string) => void;
  status: AssetStatus;
  setStatus: (v: AssetStatus) => void;
  formError: string | null;
  onSubmit: (e: React.FormEvent) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{mode === "edit" ? "Edit implement" : "Add implement"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="grid gap-4 py-2">
          {formError ? (
            <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {formError}
            </p>
          ) : null}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="imp-name">Name</Label>
              <Input
                id="imp-name"
                placeholder="Seed Drill SD-01"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rounded-xl"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="imp-cat">Category</Label>
              <Select
                value={category}
                onValueChange={(v) => v && setCategory(v as ImplementCategory)}
              >
                <SelectTrigger id="imp-cat" className="rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {implementCategories.map((c) => (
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
              <Label htmlFor="imp-reg">Registration / Code</Label>
              <Input
                id="imp-reg"
                placeholder="IMP-SD-01"
                value={registrationNo}
                onChange={(e) => setRegistrationNo(e.target.value)}
                className="rounded-xl font-mono text-sm"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="imp-model">Make / model</Label>
              <Input
                id="imp-model"
                placeholder="Shaktiman 9-Tyne"
                value={makeModel}
                onChange={(e) => setMakeModel(e.target.value)}
                className="rounded-xl"
              />
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="imp-status">Status</Label>
            <Select value={status} onValueChange={(v) => v && setStatus(v as AssetStatus)}>
              <SelectTrigger id="imp-status" className="rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="harvest">
              {mode === "edit" ? "Save changes" : "Add implement"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function MachineFormDialog({
  open,
  onOpenChange,
  mode,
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
  listRateInr,
  setListRateInr,
  pricingUnit,
  setPricingUnit,
  status,
  setStatus,
  imageUrl,
  setImageUrl,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  mode: "register" | "edit";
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
  listRateInr: string;
  setListRateInr: (v: string) => void;
  pricingUnit: "hour" | "acre" | "day" | "fixed";
  setPricingUnit: (v: "hour" | "acre" | "day" | "fixed") => void;
  status: AssetStatus;
  setStatus: (v: AssetStatus) => void;
  imageUrl: string;
  setImageUrl: (v: string) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{mode === "edit" ? "Edit machine" : "Register machine"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="grid gap-4 py-2">
          {formError ? (
            <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {formError}
            </p>
          ) : null}
          <ImageUrlField label="Machine photo" value={imageUrl} onChange={setImageUrl} />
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
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="m-rate">Rental rate (₹)</Label>
              <Input
                id="m-rate"
                type="number"
                min={0}
                step="1"
                value={listRateInr}
                onChange={(e) => setListRateInr(e.target.value)}
                className="rounded-xl"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="m-unit">Pricing unit</Label>
              <Select
                value={pricingUnit}
                onValueChange={(v) => v && setPricingUnit(v as "hour" | "acre" | "day" | "fixed")}
              >
                <SelectTrigger id="m-unit" className="rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="hour">Per hour</SelectItem>
                  <SelectItem value="acre">Per acre</SelectItem>
                  <SelectItem value="day">Per day</SelectItem>
                  <SelectItem value="fixed">Fixed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          {mode === "edit" ? (
            <div className="grid gap-1.5">
              <Label htmlFor="m-status">Status</Label>
              <Select value={status} onValueChange={(v) => v && setStatus(v as AssetStatus)}>
                <SelectTrigger id="m-status" className="rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="harvest">
              {mode === "edit" ? "Save changes" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}