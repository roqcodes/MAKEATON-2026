"use client";

import * as React from "react";

import { FormField, erpControlClass } from "@/components/erp/form-field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { OrgRole } from "@/lib/auth/guards";
import type { OperatorSkill } from "@/lib/domain/orchestration";
import type { RoleDetails } from "@/lib/domain/hr";

const SKILLS: OperatorSkill[] = [
  "seed-drill",
  "rotavator",
  "combine-certified",
  "straw-reaper",
  "night-shift",
];

type RolePackFieldsProps = {
  role: OrgRole;
  value: RoleDetails;
  onChange: (next: RoleDetails) => void;
};

export function RolePackFields({ role, value, onChange }: RolePackFieldsProps) {
  if (role === "operator" && value.kind === "operator") {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        <FormField label="Licence number" htmlFor="lic-no" required>
          <Input
            id="lic-no"
            className={erpControlClass}
            value={value.licenceNumber}
            onChange={(e) => onChange({ ...value, licenceNumber: e.target.value })}
          />
        </FormField>
        <FormField label="Licence class" htmlFor="lic-class" required>
          <Input
            id="lic-class"
            className={erpControlClass}
            value={value.licenceClass}
            onChange={(e) => onChange({ ...value, licenceClass: e.target.value })}
          />
        </FormField>
        <FormField label="Licence expiry" htmlFor="lic-exp" required>
          <Input
            id="lic-exp"
            type="date"
            className={erpControlClass}
            value={value.licenceExpiry}
            onChange={(e) => onChange({ ...value, licenceExpiry: e.target.value })}
          />
        </FormField>
        <FormField label="Years experience" htmlFor="yrs-exp" required>
          <Input
            id="yrs-exp"
            type="number"
            min={0}
            className={erpControlClass}
            value={value.yearsExperience}
            onChange={(e) => onChange({ ...value, yearsExperience: Number(e.target.value) || 0 })}
          />
        </FormField>
        <FormField label="Machine skills" htmlFor="skills" className="md:col-span-2">
          <OperatorSkillsPicker value={value.skills} onChange={(skills) => onChange({ ...value, skills })} />
        </FormField>
      </div>
    );
  }

  if (role === "mechanic" && value.kind === "mechanic") {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        <FormField label="Trade certificate" htmlFor="trade-cert" required>
          <Input
            id="trade-cert"
            className={erpControlClass}
            value={value.tradeCertificateNo}
            onChange={(e) => onChange({ ...value, tradeCertificateNo: e.target.value })}
          />
        </FormField>
        <FormField label="Specialisation" htmlFor="spec">
          <Select
            value={value.specialisation}
            onValueChange={(v) =>
              v && onChange({ ...value, specialisation: v as typeof value.specialisation })
            }
          >
            <SelectTrigger id="spec" className={erpControlClass}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="engine">Engine</SelectItem>
              <SelectItem value="hydraulics">Hydraulics</SelectItem>
              <SelectItem value="electrical">Electrical</SelectItem>
            </SelectContent>
          </Select>
        </FormField>
        <FormField label="Years experience" htmlFor="m-yrs">
          <Input
            id="m-yrs"
            type="number"
            min={0}
            className={erpControlClass}
            value={value.yearsExperience}
            onChange={(e) => onChange({ ...value, yearsExperience: Number(e.target.value) || 0 })}
          />
        </FormField>
      </div>
    );
  }

  if (role === "dispatcher" && value.kind === "dispatcher") {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        <FormField label="Languages" htmlFor="langs" hint="Comma-separated">
          <Input
            id="langs"
            className={erpControlClass}
            value={value.languages.join(", ")}
            onChange={(e) =>
              onChange({
                ...value,
                languages: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
              })
            }
          />
        </FormField>
        <FormField label="Shift" htmlFor="shift">
          <Select
            value={value.shift}
            onValueChange={(v) => v && onChange({ ...value, shift: v as typeof value.shift })}
          >
            <SelectTrigger id="shift" className={erpControlClass}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="day">Day</SelectItem>
              <SelectItem value="night">Night</SelectItem>
              <SelectItem value="flex">Flex</SelectItem>
            </SelectContent>
          </Select>
        </FormField>
      </div>
    );
  }

  if (value.kind === "office") {
    return (
      <FormField label="Designation" htmlFor="designation" required>
        <Input
          id="designation"
          className={erpControlClass}
          value={value.designation}
          onChange={(e) => onChange({ ...value, designation: e.target.value })}
        />
      </FormField>
    );
  }

  return null;
}

function OperatorSkillsPicker({
  value,
  onChange,
}: {
  value: OperatorSkill[];
  onChange: (skills: OperatorSkill[]) => void;
}) {
  const toggle = (skill: OperatorSkill) => {
    if (value.includes(skill)) onChange(value.filter((s) => s !== skill));
    else onChange([...value, skill]);
  };
  return (
    <div className="flex flex-wrap gap-2" id="skills">
      {SKILLS.map((skill) => (
        <button
          key={skill}
          type="button"
          onClick={() => toggle(skill)}
          className={`rounded-xl border px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
            value.includes(skill)
              ? "border-primary bg-primary/10 text-primary"
              : "border-border/80 bg-canvas text-muted-foreground"
          }`}
        >
          {skill.replace("-", " ")}
        </button>
      ))}
    </div>
  );
}