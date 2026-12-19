"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import * as React from "react";

import { RolePackFields } from "@/features/hr/components/role-pack-fields";
import { EmployeeAvatar } from "@/features/hr/components/employee-avatar";
import { useHr } from "@/features/hr/hr-store";
import { FormField, FormSection, erpControlClass } from "@/components/erp/form-field";
import { ImagePasteField } from "@/components/erp/image-paste-field";
import { PageHeader } from "@/components/erp/page-header";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { OrgRole } from "@/lib/auth/guards";
import {
  defaultRoleDetails,
  requiredChecklistForRole,
  type OnboardingChecklist,
  type RoleDetails,
} from "@/lib/domain/hr";

const ROLES: OrgRole[] = [
  "owner",
  "manager",
  "dispatcher",
  "mechanic",
  "operator",
  "accounts",
  "viewer",
];

type PayRow = { kind: "allowance" | "deduction"; code: string; label: string; amountInr: number };

const STEPS = ["Identity", "Role pack", "Pay", "Checklist"] as const;

export default function OnboardEmployeePage() {
  const router = useRouter();
  const { onboardEmployee } = useHr();
  const [step, setStep] = React.useState(0);

  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [role, setRole] = React.useState<OrgRole>("dispatcher");
  const [joiningDate, setJoiningDate] = React.useState(
    () => new Date().toISOString().slice(0, 10),
  );
  const [avatarDataUrl, setAvatarDataUrl] = React.useState<string | undefined>();
  const [roleDetails, setRoleDetails] = React.useState<RoleDetails>(() => defaultRoleDetails("dispatcher"));

  const [baseSalaryInr, setBaseSalaryInr] = React.useState(25000);
  const [overtimeRateInr, setOvertimeRateInr] = React.useState(100);
  const [bankAccountLast4, setBankAccountLast4] = React.useState("");
  const [upiId, setUpiId] = React.useState("");
  const [payComponents, setPayComponents] = React.useState<PayRow[]>([
    { kind: "allowance", code: "HRA", label: "HRA", amountInr: 2000 },
  ]);

  const [checklist, setChecklist] = React.useState<OnboardingChecklist>(() =>
    requiredChecklistForRole("dispatcher"),
  );

  const onRoleChange = (next: OrgRole) => {
    setRole(next);
    setRoleDetails(defaultRoleDetails(next));
    setChecklist(requiredChecklistForRole(next));
  };

  const submit = async () => {
    const ok = await onboardEmployee({
      fullName,
      email,
      password: password || undefined,
      phone,
      role,
      joiningDate,
      avatarDataUrl,
      baseSalaryInr,
      overtimeRateInr,
      bankAccountLast4,
      upiId,
      payComponents,
      roleDetails,
      onboardingChecklist: checklist,
    });
    if (ok) router.push("/admin/people");
  };

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Onboard employee"
        actions={
          <Button variant="outline" nativeButton={false} render={<Link href="/admin/people" />}>
            <ChevronLeft className="mr-1 size-4" />
            People
          </Button>
        }
      />

      <div className="erp-page-body">
        <div className="flex flex-wrap gap-2">
          {STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(idx)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                idx === step
                  ? "bg-primary text-primary-foreground"
                  : "bg-surface text-muted-foreground"
              }`}
            >
              {idx + 1}. {label}
            </button>
          ))}
        </div>

        {step === 0 ? (
          <FormSection title="Identity">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <div className="mb-2 flex items-center gap-3">
                  <EmployeeAvatar name={fullName || "New hire"} src={avatarDataUrl} className="size-12" />
                </div>
                <ImagePasteField
                  label="Profile photo"
                  value={avatarDataUrl}
                  onChange={setAvatarDataUrl}
                />
              </div>
              <FormField label="Full name" htmlFor="name" required>
                <Input id="name" className={erpControlClass} value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </FormField>
              <FormField label="Phone" htmlFor="phone" required>
                <Input id="phone" className={erpControlClass} value={phone} onChange={(e) => setPhone(e.target.value)} />
              </FormField>
              <FormField label="Email" htmlFor="email">
                <Input id="email" type="email" className={erpControlClass} value={email} onChange={(e) => setEmail(e.target.value)} />
              </FormField>
              <FormField label="Initial login password (optional)" htmlFor="password">
                <Input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Min 8 chars — creates ERP login"
                  className={erpControlClass}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </FormField>
              <FormField label="Role" htmlFor="role" required>
                <Select value={role} onValueChange={(v) => v && onRoleChange(v as OrgRole)}>
                  <SelectTrigger id="role" className={erpControlClass}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLES.map((r) => (
                      <SelectItem key={r} value={r} className="capitalize">
                        {r}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
              <FormField label="Joining date" htmlFor="join" required>
                <Input id="join" type="date" className={erpControlClass} value={joiningDate} onChange={(e) => setJoiningDate(e.target.value)} />
              </FormField>
            </div>
          </FormSection>
        ) : null}

        {step === 1 ? (
          <FormSection title="Role-specific profile">
            <RolePackFields role={role} value={roleDetails} onChange={setRoleDetails} />
          </FormSection>
        ) : null}

        {step === 2 ? (
          <FormSection title="Pay structure">
            <div className="grid gap-4 md:grid-cols-2">
              <FormField label="Monthly base (INR)" htmlFor="base" required>
                <Input
                  id="base"
                  type="number"
                  min={0}
                  className={erpControlClass}
                  value={baseSalaryInr}
                  onChange={(e) => setBaseSalaryInr(Number(e.target.value) || 0)}
                />
              </FormField>
              <FormField label="Overtime rate / hr (INR)" htmlFor="ot">
                <Input
                  id="ot"
                  type="number"
                  min={0}
                  className={erpControlClass}
                  value={overtimeRateInr}
                  onChange={(e) => setOvertimeRateInr(Number(e.target.value) || 0)}
                />
              </FormField>
              <FormField label="Bank account last 4" htmlFor="bank">
                <Input
                  id="bank"
                  maxLength={4}
                  className={erpControlClass}
                  value={bankAccountLast4}
                  onChange={(e) => setBankAccountLast4(e.target.value.replace(/\D/g, "").slice(0, 4))}
                />
              </FormField>
              <FormField label="UPI ID" htmlFor="upi">
                <Input id="upi" className={erpControlClass} value={upiId} onChange={(e) => setUpiId(e.target.value)} />
              </FormField>
            </div>
            <div className="mt-4 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Allowances</p>
              {payComponents.map((pc, idx) => (
                <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  <Input
                    className={erpControlClass}
                    placeholder="Code"
                    value={pc.code}
                    onChange={(e) =>
                      setPayComponents((rows) =>
                        rows.map((r, i) => (i === idx ? { ...r, code: e.target.value } : r)),
                      )
                    }
                  />
                  <Input
                    className={erpControlClass}
                    placeholder="Label"
                    value={pc.label}
                    onChange={(e) =>
                      setPayComponents((rows) =>
                        rows.map((r, i) => (i === idx ? { ...r, label: e.target.value } : r)),
                      )
                    }
                  />
                  <Input
                    type="number"
                    className={erpControlClass}
                    placeholder="INR"
                    value={pc.amountInr}
                    onChange={(e) =>
                      setPayComponents((rows) =>
                        rows.map((r, i) => (i === idx ? { ...r, amountInr: Number(e.target.value) || 0 } : r)),
                      )
                    }
                  />
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setPayComponents((rows) => [
                    ...rows,
                    { kind: "allowance", code: "ALL", label: "Allowance", amountInr: 0 },
                  ])
                }
              >
                Add allowance
              </Button>
            </div>
          </FormSection>
        ) : null}

        {step === 3 ? (
          <FormSection title="Onboarding checklist">
            <OnboardingChecklistFields role={role} checklist={checklist} onChange={setChecklist} />
          </FormSection>
        ) : null}

        <div className="flex justify-between border-t border-border/60 pt-4">
          <Button type="button" variant="outline" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
            <ChevronLeft className="mr-1 size-4" />
            Back
          </Button>
          {step < STEPS.length - 1 ? (
            <Button type="button" onClick={() => setStep((s) => s + 1)}>
              Next
              <ChevronRight className="ml-1 size-4" />
            </Button>
          ) : (
            <Button type="button" onClick={submit}>
              Complete onboarding
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function OnboardingChecklistFields({
  role,
  checklist,
  onChange,
}: {
  role: OrgRole;
  checklist: OnboardingChecklist;
  onChange: (c: OnboardingChecklist) => void;
}) {
  const items: { key: keyof OnboardingChecklist; label: string }[] = [
    { key: "photo", label: "Profile photo captured" },
    { key: "idProof", label: "Government ID verified" },
    { key: "bankProof", label: "Bank / UPI proof on file" },
  ];
  if (role === "operator") {
    items.push({ key: "drivingLicence", label: "Driving licence verified" });
  }
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <label key={item.key} className="flex items-center gap-3 text-sm">
          <Checkbox
            checked={Boolean(checklist[item.key])}
            onCheckedChange={(v) => onChange({ ...checklist, [item.key]: Boolean(v) })}
          />
          {item.label}
        </label>
      ))}
    </div>
  );
}