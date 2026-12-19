"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertTriangle, ChevronLeft } from "lucide-react";
import * as React from "react";

import { EmployeeAvatar } from "@/features/hr/components/employee-avatar";
import { useHr } from "@/features/hr/hr-store";
import { FormSection } from "@/components/erp/form-field";
import { PageHeader } from "@/components/erp/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { formatPaise } from "@/lib/domain/finance";
import { licenceExpiryWarning } from "@/lib/domain/hr";
import type { OnboardingChecklist } from "@/lib/domain/hr";

export default function EmployeeProfilePage() {
  const params = useParams<{ id: string }>();
  const { state, updateChecklist } = useHr();
  const employee = state.employees.find((e) => e.id === params.id);

  if (!employee) {
    return (
      <div className="flex flex-1 flex-col p-6">
        <p className="text-muted-foreground">Employee not found.</p>
        <Button className="mt-4 w-fit" variant="outline" nativeButton={false} render={<Link href="/admin/people" />}>
          Back to People
        </Button>
      </div>
    );
  }

  const licenceWarn =
    employee.roleDetails.kind === "operator" &&
    licenceExpiryWarning(employee.roleDetails.licenceExpiry);

  const setChecklist = (checklist: OnboardingChecklist) => {
    updateChecklist(employee.id, checklist);
  };

  const checklistItems: { key: keyof OnboardingChecklist; label: string }[] = [
    { key: "photo", label: "Profile photo" },
    { key: "idProof", label: "Government ID" },
    { key: "bankProof", label: "Bank / UPI proof" },
  ];
  if (employee.role === "operator") {
    checklistItems.push({ key: "drivingLicence", label: "Driving licence" });
  }

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title={employee.fullName}
        meta={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="font-mono text-xs">
              {employee.employeeCode}
            </Badge>
            <Badge variant="outline" className="capitalize">
              {employee.role}
            </Badge>
            <Badge
              variant="outline"
              className={
                employee.employmentStatus === "active"
                  ? "border-success/30 bg-success/15 text-success"
                  : "border-warning/40 bg-warning/15 text-warning-foreground"
              }
            >
              {employee.employmentStatus.replace("_", " ")}
            </Badge>
            {licenceWarn ? (
              <Badge variant="outline" className="border-warning/40 text-warning-foreground">
                <AlertTriangle className="mr-1 size-3" />
                Licence expiring soon
              </Badge>
            ) : null}
          </div>
        }
        actions={
          <Button variant="outline" nativeButton={false} render={<Link href="/admin/people" />}>
            <ChevronLeft className="mr-1 size-4" />
            People
          </Button>
        }
      />

      <div className="erp-page-body space-y-6">
        <div className="flex flex-wrap items-start gap-6 rounded-2xl border border-border/60 bg-canvas p-4 shadow-soft md:p-6">
          <EmployeeAvatar name={employee.fullName} src={employee.avatarDataUrl} className="size-20" />
          <ContactBlock employee={employee} />
        </div>

        <FormSection title="Onboarding checklist">
          <div className="space-y-3">
            {checklistItems.map((item) => (
              <label key={item.key} className="flex items-center gap-3 text-sm">
                <Checkbox
                  checked={Boolean(employee.onboardingChecklist[item.key])}
                  onCheckedChange={(v) =>
                    setChecklist({ ...employee.onboardingChecklist, [item.key]: Boolean(v) })
                  }
                />
                {item.label}
              </label>
            ))}
          </div>
        </FormSection>

        <FormSection title="Role profile">
          <RoleDetailView details={employee.roleDetails} />
        </FormSection>

        <FormSection title="Pay structure">
          <div className="grid gap-3 text-sm md:grid-cols-2">
            <p>
              <span className="text-muted-foreground">Base salary</span>
              <span className="ml-2 tabular-nums font-semibold">{formatPaise(employee.baseSalaryPaise)}</span>
            </p>
            <p>
              <span className="text-muted-foreground">Overtime / hr</span>
              <span className="ml-2 tabular-nums font-semibold">{formatPaise(employee.overtimeRatePaise)}</span>
            </p>
            {employee.upiId ? (
              <p>
                <span className="text-muted-foreground">UPI</span>
                <span className="ml-2 font-mono text-xs">{employee.upiId}</span>
              </p>
            ) : null}
            {employee.bankAccountLast4 ? (
              <p>
                <span className="text-muted-foreground">Bank</span>
                <span className="ml-2 font-mono text-xs">•••• {employee.bankAccountLast4}</span>
              </p>
            ) : null}
          </div>
          {employee.payComponents.length > 0 ? (
            <ul className="mt-4 space-y-1 text-sm">
              {employee.payComponents.map((pc) => (
                <li key={pc.id} className="flex justify-between gap-4 border-b border-border/40 py-2 last:border-0">
                  <span>{pc.label}</span>
                  <span className="tabular-nums font-medium">{formatPaise(pc.amountPaise)}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </FormSection>
      </div>
    </div>
  );
}

function ContactBlock({
  employee,
}: {
  employee: {
    phone?: string;
    email?: string;
    joiningDate: string;
  };
}) {
  return (
    <div className="min-w-0 space-y-1 text-sm">
      {employee.phone ? <p className="tabular-nums">{employee.phone}</p> : null}
      {employee.email ? <p className="text-muted-foreground">{employee.email}</p> : null}
      <p className="text-xs text-muted-foreground">
        Joined {new Date(employee.joiningDate).toLocaleDateString("en-IN")}
      </p>
    </div>
  );
}

function RoleDetailView({
  details,
}: {
  details: import("@/lib/domain/hr").RoleDetails;
}) {
  if (details.kind === "operator") {
    return (
      <dl className="grid gap-2 text-sm md:grid-cols-2">
        <DetailRow label="Licence" value={details.licenceNumber} />
        <DetailRow label="Class" value={details.licenceClass} />
        <DetailRow label="Expiry" value={details.licenceExpiry} />
        <DetailRow label="Experience" value={`${details.yearsExperience} years`} />
        <DetailRow label="Skills" value={details.skills.join(", ") || "—"} />
      </dl>
    );
  }
  if (details.kind === "mechanic") {
    return (
      <dl className="grid gap-2 text-sm md:grid-cols-2">
        <DetailRow label="Certificate" value={details.tradeCertificateNo} />
        <DetailRow label="Specialisation" value={details.specialisation} />
        <DetailRow label="Experience" value={`${details.yearsExperience} years`} />
      </dl>
    );
  }
  if (details.kind === "dispatcher") {
    return (
      <dl className="grid gap-2 text-sm md:grid-cols-2">
        <DetailRow label="Languages" value={details.languages.join(", ")} />
        <DetailRow label="Shift" value={details.shift} />
      </dl>
    );
  }
  return <p className="text-sm">{details.designation}</p>;
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wider text-muted-foreground">{label}</dt>
      <dd className="font-medium capitalize">{value}</dd>
    </div>
  );
}