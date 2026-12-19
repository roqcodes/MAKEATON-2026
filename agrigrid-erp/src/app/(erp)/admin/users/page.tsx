"use client";

import * as React from "react";
import { toast } from "sonner";
import { UserPlus } from "lucide-react";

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
import type { OrgRole } from "@/lib/auth/guards";

type Member = {
  id: string;
  name: string;
  email: string;
  role: OrgRole;
  isActive: boolean;
};

const ALL_ROLES: OrgRole[] = [
  "owner",
  "manager",
  "dispatcher",
  "mechanic",
  "operator",
  "accounts",
  "viewer",
];

const INITIAL_MEMBERS: Member[] = [
  { id: "u1", name: "Arvind Sharma", email: "owner@dharti.demo", role: "owner", isActive: true },
  { id: "u2", name: "Neha Joshi", email: "dispatch@dharti.demo", role: "dispatcher", isActive: true },
  { id: "u3", name: "Kailash Verma", email: "accounts@dharti.demo", role: "accounts", isActive: true },
  { id: "u4", name: "Raju Mechanic", email: "mechanic@dharti.demo", role: "mechanic", isActive: true },
  { id: "u5", name: "Ramesh Yadav", email: "operator1@dharti.demo", role: "operator", isActive: true },
];

export default function AdminUsersPage() {
  const [members, setMembers] = React.useState<Member[]>(INITIAL_MEMBERS);
  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [role, setRole] = React.useState<OrgRole>("dispatcher");

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    setMembers((prev) => [
      { id: `u-${Date.now()}`, name, email, role, isActive: true },
      ...prev,
    ]);
    toast.success(`Invited ${name} as ${role}`);
    setName("");
    setEmail("");
    setInviteOpen(false);
  };

  const updateRole = (id: string, nextRole: OrgRole) => {
    setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, role: nextRole } : m)));
    toast.success(`Updated role to ${nextRole}`);
  };

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Users & permissions"
        description="Manage organization members and role gates (`owner`, `dispatcher`, `accounts`, `mechanic`, `operator`, `viewer`)."
        crumbs={[{ label: "Administration" }, { label: "Users & permissions" }]}
        actions={
          <Button onClick={() => setInviteOpen(true)}>
            <UserPlus className="mr-1.5 size-4" />
            Invite member
          </Button>
        }
      />

      <div className="flex-1 p-4 md:p-6">
        <div className="overflow-x-auto rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Assign role</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="font-medium">{m.name}</TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">{m.email}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">{m.role}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="border-success/30 bg-success/15 text-success">
                      {m.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end">
                      <Select value={m.role} onValueChange={(v) => v && updateRole(m.id, v as OrgRole)}>
                        <SelectTrigger className="w-36">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ALL_ROLES.map((r) => (
                            <SelectItem key={r} value={r} className="capitalize">{r}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Invite Member</DialogTitle>
            <DialogDescription>Assigns an `organization_members` role for RLS and action guards.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleInvite} className="grid gap-4 py-2">
            <div className="grid gap-1.5">
              <Label htmlFor="inv-name">Full name</Label>
              <Input id="inv-name" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="inv-email">Email</Label>
              <Input id="inv-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="inv-role">Role</Label>
              <Select value={role} onValueChange={(v) => v && setRole(v as OrgRole)}>
                <SelectTrigger id="inv-role"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ALL_ROLES.map((r) => (
                    <SelectItem key={r} value={r} className="capitalize">{r}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setInviteOpen(false)}>Cancel</Button>
              <Button type="submit">Send invite</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
