"use client";

import Link from "next/link";
import { AlertTriangle, UserPlus } from "lucide-react";
import * as React from "react";

import { EmployeeAvatar } from "@/features/hr/components/employee-avatar";
import { useHr } from "@/features/hr/hr-store";
import { ErpTable } from "@/components/erp/erp-table";
import { PageHeader } from "@/components/erp/page-header";
import { Stat, StatStrip } from "@/components/erp/stat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatPaise } from "@/lib/domain/finance";
import { licenceExpiryWarning } from "@/lib/domain/hr";

export default function PeopleDirectoryPage() {
  const { state } = useHr();

  const active = state.employees.filter((e) => e.employmentStatus === "active").length;
  const onboarding = state.employees.filter((e) => e.employmentStatus === "onboarding").length;
  const onLeave = state.employees.filter((e) => e.employmentStatus === "on_leave").length;

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="People"
        actions={
          <Button nativeButton={false} render={<Link href="/admin/people/new" />}>
            <UserPlus className="mr-1.5 size-4" />
            Onboard employee
          </Button>
        }
      />

      <div className="erp-page-body space-y-6">
        <StatStrip>
          <Stat label="Active" value={String(active)} tone="success" />
          <Stat label="Onboarding" value={String(onboarding)} tone="warning" />
          <Stat label="On leave" value={String(onLeave)} tone="default" />
        </StatStrip>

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
              </TableRow>
            </TableHeader>
            <TableBody>
              {state.employees.map((e) => {
                const licenceWarn =
                  e.roleDetails.kind === "operator" &&
                  licenceExpiryWarning(e.roleDetails.licenceExpiry);
                return (
                  <TableRow key={e.id} className="cursor-pointer hover:bg-surface/80">
                    <TableCell>
                      <Link href={`/admin/people/${e.id}`} className="block">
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
                    <TableCell className="tabular-nums text-right font-medium">
                      {formatPaise(e.baseSalaryPaise)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </ErpTable>
      </div>
    </div>
  );
}