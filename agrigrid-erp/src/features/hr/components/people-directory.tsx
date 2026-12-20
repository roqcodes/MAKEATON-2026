"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, Award, CalendarOff, Trash2, UserPlus, Users } from "lucide-react";
import * as React from "react";

import { EmployeeAvatar } from "@/features/hr/components/employee-avatar";
import { useHr } from "@/features/hr/hr-store";
import { useOrchestration } from "@/features/orchestration/orchestration-store";
import { ErpTable } from "@/components/erp/erp-table";
import { PageHeader } from "@/components/erp/page-header";
import { Stat, StatStrip } from "@/components/erp/stat";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { OrgRole } from "@/lib/auth/guards";
import { formatPaise } from "@/lib/domain/finance";
import { licenceExpiryWarning, type EmployeeRecord } from "@/lib/domain/hr";
import { formatInr } from "@/lib/domain/fleet";
import type { OperatorRecord } from "@/lib/domain/orchestration";
import { useStaffSession } from "@/features/session/session-context";

type PeopleTab = "all" | "operators" | "mechanics" | "office";

const TAB_ROLES: Record<Exclude<PeopleTab, "all" | "operators">, OrgRole[]> = {
  mechanics: ["mechanic"],
  office: ["owner", "manager", "accounts", "viewer"],
};

function employeesForTab(employees: EmployeeRecord[], tab: PeopleTab): EmployeeRecord[] {
  if (tab === "all") return employees;
  if (tab === "operators") return employees.filter((e) => e.role === "operator");
  const roles = TAB_ROLES[tab as keyof typeof TAB_ROLES];
  return employees.filter((e) => roles?.includes(e.role));
}

export function PeopleDirectory() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const session = useStaffSession();
  const canOnboard = session?.role === "owner" || session?.role === "manager";

  const tabParam = searchParams.get("tab");
  const initialTab: PeopleTab =
    tabParam === "operators" ||
    tabParam === "mechanics" ||
    tabParam === "office" ||
    tabParam === "all"
      ? tabParam
      : "all";

  const [tab, setTab] = React.useState<PeopleTab>(initialTab);
  React.useEffect(() => setTab(initialTab), [initialTab]);

  const onTabChange = (value: string) => {
    const next = value as PeopleTab;
    setTab(next);
    const params = new URLSearchParams(searchParams.toString());
    if (next === "all") params.delete("tab");
    else params.set("tab", next);
    const q = params.toString();
    router.replace(q ? `/admin/people?${q}` : "/admin/people", { scroll: false });
  };

  const { state: hr, removeEmployee } = useHr();
  const { state: orch, addOperatorLeave } = useOrchestration();

  const [removeTarget, setRemoveTarget] = React.useState<EmployeeRecord | null>(null);
  const [removing, setRemoving] = React.useState(false);

  const [leaveTarget, setLeaveTarget] = React.useState<OperatorRecord | null>(null);
  const [leaveStart, setLeaveStart] = React.useState("2026-12-22T00:00");
  const [leaveEnd, setLeaveEnd] = React.useState("2026-12-22T23:59");
  const [leaveReason, setLeaveReason] = React.useState("Sick leave");

  const filtered = employeesForTab(hr.employees, tab);
  const active = filtered.filter((e) => e.employmentStatus === "active").length;
  const onboarding = filtered.filter((e) => e.employmentStatus === "onboarding").length;

  const operatorRows = orch.operators;
  const unavailCount = orch.operatorUnavailability.length;
  const combineCert = operatorRows.filter((o) => o.skills.includes("combine-certified")).length;

  const getVillageName = (id: string) => orch.villages.find((v) => v.id === id)?.name ?? "—";

  const handleLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveTarget) return;
    const ok = await addOperatorLeave({
      operatorId: leaveTarget.id,
      startsAt: new Date(leaveStart).toISOString(),
      endsAt: new Date(leaveEnd).toISOString(),
      reason: leaveReason,
    });
    if (ok) setLeaveTarget(null);
  };

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="People"
        actions={
          canOnboard ? (
            <Button nativeButton={false} render={<Link href="/admin/people/new" />}>
              <UserPlus className="mr-1.5 size-4" />
              Add person
            </Button>
          ) : null
        }
      />

      <div className="erp-page-body">
        <Tabs value={tab} onValueChange={onTabChange}>
          <TabsList className="w-full max-w-full justify-start">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="operators">Operators</TabsTrigger>
            <TabsTrigger value="mechanics">Mechanics</TabsTrigger>
            <TabsTrigger value="office">Office</TabsTrigger>
          </TabsList>

          <TabsContent value={tab} className="mt-4 space-y-4">
            {tab === "operators" ? (
              <StatStrip>
                <Stat compact icon={Users} label="Operators" value={String(operatorRows.length)} />
                <Stat compact icon={Award} tone="success" label="Combine-certified" value={String(combineCert)} />
                <Stat compact icon={CalendarOff} tone="warning" label="Leave blocks" value={String(unavailCount)} />
              </StatStrip>
            ) : (
              <StatStrip>
                <Stat label="Active" value={String(active)} tone="success" />
                <Stat label="Onboarding" value={String(onboarding)} tone="warning" />
                <Stat label="Shown" value={String(filtered.length)} />
              </StatStrip>
            )}

            {tab === "operators" ? (
              <OperatorsTable
                employees={hr.employees.filter((e) => e.role === "operator")}
                orch={orch}
                getVillageName={getVillageName}
                onMarkLeave={setLeaveTarget}
              />
            ) : (
              <StaffTable
                employees={filtered}
                canRemove={canOnboard}
                onRemove={setRemoveTarget}
              />
            )}
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={!!removeTarget} onOpenChange={(open) => !open && !removing && setRemoveTarget(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Remove staff member?</DialogTitle>
            <DialogDescription>
              This removes <strong>{removeTarget?.fullName}</strong> ({removeTarget?.role}) from the
              organization, deactivates any linked operator roster entry, and revokes their login access.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={removing} onClick={() => setRemoveTarget(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={removing}
              onClick={async () => {
                if (!removeTarget) return;
                setRemoving(true);
                const ok = await removeEmployee(removeTarget.id);
                setRemoving(false);
                if (ok) setRemoveTarget(null);
              }}
            >
              {removing ? "Removing…" : "Remove"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!leaveTarget} onOpenChange={(open) => !open && setLeaveTarget(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Mark unavailable ({leaveTarget?.displayName})</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleLeave} className="grid gap-4 py-2">
            <div className="grid gap-1.5">
              <Label htmlFor="lv-start">From</Label>
              <Input
                id="lv-start"
                type="datetime-local"
                value={leaveStart}
                onChange={(e) => setLeaveStart(e.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="lv-end">To</Label>
              <Input
                id="lv-end"
                type="datetime-local"
                value={leaveEnd}
                onChange={(e) => setLeaveEnd(e.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="lv-reason">Reason</Label>
              <Input
                id="lv-reason"
                value={leaveReason}
                onChange={(e) => setLeaveReason(e.target.value)}
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setLeaveTarget(null)}>
                Cancel
              </Button>
              <Button type="submit">Save block</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StaffTable({
  employees,
  canRemove,
  onRemove,
}: {
  employees: EmployeeRecord[];
  canRemove: boolean;
  onRemove: (employee: EmployeeRecord) => void;
}) {
  if (employees.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border bg-canvas px-4 py-10 text-center text-sm text-muted-foreground">
        No people in this filter.
      </p>
    );
  }

  return (
    <ErpTable>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12" />
            <TableHead>Name</TableHead>
            <TableHead>Code</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Base salary</TableHead>
            {canRemove ? <TableHead className="w-16 text-right">Action</TableHead> : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {employees.map((e) => {
            const licenceWarn =
              e.roleDetails.kind === "operator" && licenceExpiryWarning(e.roleDetails.licenceExpiry);
            return (
              <TableRow key={e.id} className="hover:bg-muted/40">
                <TableCell>
                  <Link href={`/admin/people/${e.id}`}>
                    <EmployeeAvatar name={e.fullName} src={e.avatarDataUrl} />
                  </Link>
                </TableCell>
                <TableCell>
                  <Link href={`/admin/people/${e.id}`} className="font-medium hover:underline">
                    {e.fullName}
                    {licenceWarn ? (
                      <AlertTriangle className="ml-1.5 inline size-3.5 text-warning" aria-hidden />
                    ) : null}
                  </Link>
                </TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">{e.employeeCode}</TableCell>
                <TableCell>
                  <Badge variant="outline" className="capitalize">
                    {e.role}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge
                    variant="outline"
                    className={
                      e.employmentStatus === "active"
                        ? "border-success/30 bg-success/15 text-success"
                        : e.employmentStatus === "onboarding"
                          ? "border-warning/40 bg-warning/15 text-warning-foreground"
                          : ""
                    }
                  >
                    {e.employmentStatus.replace("_", " ")}
                  </Badge>
                </TableCell>
                <TableCell className="tabular-nums text-right font-medium">{formatPaise(e.baseSalaryPaise)}</TableCell>
                {canRemove ? (
                  <TableCell className="text-right">
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      title={`Remove ${e.fullName}`}
                      aria-label={`Remove ${e.fullName}`}
                      onClick={() => onRemove(e)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </TableCell>
                ) : null}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </ErpTable>
  );
}

function OperatorsTable({
  employees,
  orch,
  getVillageName,
  onMarkLeave,
}: {
  employees: EmployeeRecord[];
  orch: ReturnType<typeof useOrchestration>["state"];
  getVillageName: (id: string) => string;
  onMarkLeave: (op: OperatorRecord) => void;
}) {
  const employeeByOperatorId = new Map(
    employees.filter((e) => e.operatorId).map((e) => [e.operatorId as string, e]),
  );

  if (orch.operators.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border bg-canvas px-4 py-10 text-center text-sm text-muted-foreground">
        No operators yet. Add a person with role Operator — HR profile and scheduling roster stay in sync.
      </p>
    );
  }

  return (
    <ErpTable>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12" />
            <TableHead>Person</TableHead>
            <TableHead>Home village</TableHead>
            <TableHead>Skills</TableHead>
            <TableHead className="text-right">Rate / hr</TableHead>
            <TableHead className="text-right">Jobs</TableHead>
            <TableHead>Availability</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orch.operators.map((op) => {
            const emp = employeeByOperatorId.get(op.id);
            const jobCount = orch.reservations.filter((r) => r.operatorId === op.id).length;
            const leaves = orch.operatorUnavailability.filter((u) => u.operatorId === op.id);
            return (
              <TableRow key={op.id}>
                <TableCell>
                  {emp ? (
                    <Link href={`/admin/people/${emp.id}`}>
                      <EmployeeAvatar name={emp.fullName} src={emp.avatarDataUrl} />
                    </Link>
                  ) : null}
                </TableCell>
                <TableCell>
                  {emp ? (
                    <Link href={`/admin/people/${emp.id}`} className="font-medium hover:underline">
                      {emp.fullName}
                    </Link>
                  ) : (
                    <span className="font-medium">{op.displayName}</span>
                  )}
                  <div className="font-mono text-xs text-muted-foreground">{op.phone}</div>
                  {!emp ? (
                    <p className="text-[11px] text-warning">No HR profile linked — complete onboarding.</p>
                  ) : null}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">{getVillageName(op.homeVillageId)}</TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {op.skills.map((s) => (
                      <Badge key={s} variant="outline" className="text-[11px] capitalize">
                        {s.replace("-", " ")}
                      </Badge>
                    ))}
                  </div>
                </TableCell>
                <TableCell className="tabular-nums text-right">{formatInr(op.hourlyRateInr)}</TableCell>
                <TableCell className="tabular-nums text-right font-semibold">{jobCount}</TableCell>
                <TableCell>
                  {leaves.length === 0 ? (
                    <span className="text-xs text-success">Available</span>
                  ) : (
                    <div className="space-y-1">
                      {leaves.map((l) => (
                        <Badge
                          key={l.id}
                          variant="outline"
                          className="border-warning/40 bg-warning/15 text-[10px] text-warning-foreground"
                        >
                          {new Date(l.startsAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}:{" "}
                          {l.reason}
                        </Badge>
                      ))}
                    </div>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <Button size="sm" variant="outline" onClick={() => onMarkLeave(op)}>
                    <CalendarOff className="mr-1.5 size-3.5" />
                    Leave
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </ErpTable>
  );
}
