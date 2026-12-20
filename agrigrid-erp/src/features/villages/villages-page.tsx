"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { MapPin, Pencil, Plus, Trash2, UserCheck, Users } from "lucide-react";
import { toast } from "sonner";

import { ErpTable } from "@/components/erp/erp-table";
import { PageHeader } from "@/components/erp/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  deletePricingAgreementAction,
  saveFarmerGroupAction,
  saveFarmerGroupMembersAction,
  savePricingAgreementAction,
  saveVillageAction,
} from "@/features/customers/actions";
import type {
  Customer,
  FarmerGroup,
  PricingAgreement,
  Village,
} from "@/lib/domain/customers/types";
import type { OrgContext } from "@/lib/services/org";
import { pricingUnits } from "@/lib/validation/villages";

type CatalogOption = {
  id: string;
  name: string;
  defaultUnit: string;
  defaultRateInr: number;
};

type VillagesPageProps = {
  villages: Village[];
  groups: FarmerGroup[];
  agreements: PricingAgreement[];
  customers: Customer[];
  catalogNames: Record<string, string>;
  catalogItems: CatalogOption[];
  org: OrgContext;
};

type PricingUnit = (typeof pricingUnits)[number];

function isPricingUnit(v: string): v is PricingUnit {
  return (pricingUnits as readonly string[]).includes(v);
}

function getGroupVillageIds(g: FarmerGroup): string[] {
  if (g.villageIds.length > 0) return g.villageIds;
  return g.villageId ? [g.villageId] : [];
}

export function VillagesPage({
  villages,
  groups,
  agreements,
  customers,
  catalogNames,
  catalogItems,
  org,
}: VillagesPageProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState("villages");

  // Village form state
  const [villageOpen, setVillageOpen] = React.useState(false);
  const [editingVillage, setEditingVillage] = React.useState<Village | null>(null);
  const [villageName, setVillageName] = React.useState("");
  const [villageDistrict, setVillageDistrict] = React.useState("");
  const [villageTravel, setVillageTravel] = React.useState("");
  const [villageSaving, setVillageSaving] = React.useState(false);

  // Farmer group form state
  const [groupOpen, setGroupOpen] = React.useState(false);
  const [editingGroup, setEditingGroup] = React.useState<FarmerGroup | null>(null);
  const [groupName, setGroupName] = React.useState("");
  const [groupVillageIds, setGroupVillageIds] = React.useState<string[]>([]);
  const [groupVillageQuery, setGroupVillageQuery] = React.useState("");
  const [groupLeaderId, setGroupLeaderId] = React.useState("");
  const [groupDiscount, setGroupDiscount] = React.useState("0");
  const [groupSaving, setGroupSaving] = React.useState(false);

  // Member allocation dialog state
  const [membersGroup, setMembersGroup] = React.useState<FarmerGroup | null>(null);
  const [selectedMemberIds, setSelectedMemberIds] = React.useState<string[]>([]);
  const [memberQuery, setMemberQuery] = React.useState("");
  const [membersSaving, setMembersSaving] = React.useState(false);

  // Pricing agreement form state
  const [rateOpen, setRateOpen] = React.useState(false);
  const [rateGroup, setRateGroup] = React.useState<FarmerGroup | null>(null);
  const [editingRate, setEditingRate] = React.useState<PricingAgreement | null>(null);
  const [rateServiceId, setRateServiceId] = React.useState("");
  const [rateUnit, setRateUnit] = React.useState<PricingUnit>("acre");
  const [rateAmount, setRateAmount] = React.useState("");
  const [rateValidFrom, setRateValidFrom] = React.useState("");
  const [rateValidTo, setRateValidTo] = React.useState("");
  const [rateSaving, setRateSaving] = React.useState(false);
  const [deletingRateId, setDeletingRateId] = React.useState<string | null>(null);

  const farmers = React.useMemo(
    () => customers.filter((c) => c.kind === "farmer"),
    [customers],
  );
  const villageMap = React.useMemo(() => new Map(villages.map((v) => [v.id, v.name])), [villages]);
  const groupNameMap = React.useMemo(() => new Map(groups.map((g) => [g.id, g.name])), [groups]);

  const membersByGroup = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const c of customers) {
      if (c.farmerGroupId) {
        map.set(c.farmerGroupId, (map.get(c.farmerGroupId) ?? 0) + 1);
      }
    }
    return map;
  }, [customers]);

  // Eligible leaders for the Create/Edit Group dialog (registered farmers in selected villages)
  const eligibleLeaders = React.useMemo(() => {
    if (groupVillageIds.length === 0) return [];
    const allowed = new Set(groupVillageIds);
    return farmers.filter((f) => f.villageId != null && allowed.has(f.villageId));
  }, [farmers, groupVillageIds]);

  React.useEffect(() => {
    if (!groupOpen) return;
    if (groupLeaderId && !eligibleLeaders.some((f) => f.id === groupLeaderId)) {
      setGroupLeaderId("");
    }
  }, [groupOpen, groupLeaderId, eligibleLeaders]);

  // Eligible farmers for the Manage Farmers dialog (registered farmers in the group's villages)
  const memberDialogAllowedVillages = React.useMemo(() => {
    if (!membersGroup) return new Set<string>();
    return new Set(getGroupVillageIds(membersGroup));
  }, [membersGroup]);

  const resolvedMembersLeaderId = React.useMemo(() => {
    if (!membersGroup) return null;
    if (membersGroup.leaderCustomerId) return membersGroup.leaderCustomerId;
    if (!membersGroup.leaderName) return null;
    const match = farmers.find(
      (f) =>
        f.displayName === membersGroup.leaderName &&
        f.villageId != null &&
        memberDialogAllowedVillages.has(f.villageId),
    );
    return match?.id ?? null;
  }, [membersGroup, farmers, memberDialogAllowedVillages]);

  const eligibleMembers = React.useMemo(() => {
    if (!membersGroup) return [];
    const q = memberQuery.trim().toLowerCase();
    return farmers.filter((f) => {
      if (!f.villageId || !memberDialogAllowedVillages.has(f.villageId)) return false;
      if (!q) return true;
      const villageName = villageMap.get(f.villageId)?.toLowerCase() ?? "";
      return (
        f.displayName.toLowerCase().includes(q) ||
        (f.phone?.toLowerCase().includes(q) ?? false) ||
        villageName.includes(q)
      );
    });
  }, [membersGroup, farmers, memberDialogAllowedVillages, memberQuery, villageMap]);

  function openCreateVillage() {
    setEditingVillage(null);
    setVillageName("");
    setVillageDistrict(org.bighaDistrictLabel ?? "");
    setVillageTravel("");
    setVillageOpen(true);
  }

  function openEditVillage(v: Village) {
    setEditingVillage(v);
    setVillageName(v.name);
    setVillageDistrict(v.district ?? "");
    setVillageTravel(v.travelMinutesFromYard != null ? String(v.travelMinutesFromYard) : "");
    setVillageOpen(true);
  }

  async function handleSaveVillage(e: React.FormEvent) {
    e.preventDefault();
    const travelTrimmed = villageTravel.trim();
    const parsedTravel = travelTrimmed === "" ? null : Number(travelTrimmed);
    if (parsedTravel != null && (!Number.isInteger(parsedTravel) || parsedTravel < 0)) {
      toast.error("Travel time must be a whole number of minutes.");
      return;
    }
    setVillageSaving(true);
    const result = await saveVillageAction({
      id: editingVillage?.id,
      name: villageName,
      district: villageDistrict || null,
      travelMinutesFromYard: parsedTravel,
    });
    setVillageSaving(false);
    if (!result.ok) {
      toast.error(result.error.message);
      return;
    }
    toast.success(editingVillage ? "Village updated." : "Village added.");
    setVillageOpen(false);
    router.refresh();
  }

  function openCreateGroup() {
    setEditingGroup(null);
    setGroupName("");
    setGroupVillageIds([]);
    setGroupVillageQuery("");
    setGroupLeaderId("");
    setGroupDiscount("0");
    setGroupOpen(true);
  }

  function openEditGroup(g: FarmerGroup) {
    const vIds = getGroupVillageIds(g);
    const allowed = new Set(vIds);
    const matchedLeader =
      (g.leaderCustomerId && farmers.some((f) => f.id === g.leaderCustomerId)
        ? g.leaderCustomerId
        : farmers.find(
            (f) =>
              f.displayName === g.leaderName &&
              f.villageId != null &&
              allowed.has(f.villageId),
          )?.id) ?? "";
    setEditingGroup(g);
    setGroupName(g.name);
    setGroupVillageIds(vIds);
    setGroupVillageQuery("");
    setGroupLeaderId(matchedLeader);
    setGroupDiscount(String(g.agreedDiscountBps / 100));
    setGroupOpen(true);
  }

  function toggleGroupVillage(villageId: string) {
    setGroupVillageIds((prev) =>
      prev.includes(villageId) ? prev.filter((id) => id !== villageId) : [...prev, villageId],
    );
  }

  async function handleSaveGroup(e: React.FormEvent) {
    e.preventDefault();
    if (groupVillageIds.length === 0) {
      toast.error("Select at least one village for the group.");
      return;
    }
    if (!groupLeaderId) {
      toast.error("Select an existing registered farmer as the group leader.");
      return;
    }
    const discountPct = Number(groupDiscount || 0);
    if (!Number.isFinite(discountPct) || discountPct < 0 || discountPct > 100) {
      toast.error("Discount must be between 0% and 100%.");
      return;
    }
    setGroupSaving(true);
    const result = await saveFarmerGroupAction({
      id: editingGroup?.id,
      name: groupName,
      villageIds: groupVillageIds,
      leaderCustomerId: groupLeaderId,
      agreedDiscountPct: discountPct,
    });
    setGroupSaving(false);
    if (!result.ok) {
      toast.error(result.error.message);
      return;
    }
    toast.success(editingGroup ? "Farmer group updated." : "Farmer group created.");
    setGroupOpen(false);
    router.refresh();
  }

  function openManageMembers(g: FarmerGroup) {
    const allowed = new Set(getGroupVillageIds(g));
    const current = farmers
      .filter((f) => f.farmerGroupId === g.id && f.villageId != null && allowed.has(f.villageId))
      .map((f) => f.id);
    const leaderId =
      g.leaderCustomerId ??
      farmers.find(
        (f) => f.displayName === g.leaderName && f.villageId != null && allowed.has(f.villageId),
      )?.id ??
      null;
    if (leaderId && !current.includes(leaderId)) current.push(leaderId);
    setMembersGroup(g);
    setSelectedMemberIds(current);
    setMemberQuery("");
  }

  function toggleMember(farmerId: string) {
    if (farmerId === resolvedMembersLeaderId) return;
    setSelectedMemberIds((prev) =>
      prev.includes(farmerId) ? prev.filter((id) => id !== farmerId) : [...prev, farmerId],
    );
  }

  async function handleSaveMembers(e: React.FormEvent) {
    e.preventDefault();
    if (!membersGroup) return;
    setMembersSaving(true);
    const result = await saveFarmerGroupMembersAction({
      farmerGroupId: membersGroup.id,
      customerIds: selectedMemberIds,
    });
    setMembersSaving(false);
    if (!result.ok) {
      toast.error(result.error.message);
      return;
    }
    toast.success(`Saved ${result.data.memberCount} farmers in ${membersGroup.name}.`);
    setMembersGroup(null);
    router.refresh();
  }

  function openCreateRate(g: FarmerGroup) {
    const first = catalogItems[0];
    setRateGroup(g);
    setEditingRate(null);
    setRateServiceId(first?.id ?? "");
    setRateUnit(first && isPricingUnit(first.defaultUnit) ? first.defaultUnit : "acre");
    setRateAmount(first ? String(first.defaultRateInr) : "");
    setRateValidFrom("");
    setRateValidTo("");
    setRateOpen(true);
  }

  function openEditRate(g: FarmerGroup, a: PricingAgreement) {
    setRateGroup(g);
    setEditingRate(a);
    setRateServiceId(a.serviceCatalogItemId);
    setRateUnit(isPricingUnit(a.unit) ? a.unit : "acre");
    setRateAmount(String(a.rateInr));
    setRateValidFrom(a.validFrom ?? "");
    setRateValidTo(a.validTo ?? "");
    setRateOpen(true);
  }

  function handleServiceChange(nextId: string) {
    setRateServiceId(nextId);
    if (!editingRate) {
      const item = catalogItems.find((c) => c.id === nextId);
      if (item) {
        if (isPricingUnit(item.defaultUnit)) setRateUnit(item.defaultUnit);
        setRateAmount(String(item.defaultRateInr));
      }
    }
  }

  async function handleSaveRate(e: React.FormEvent) {
    e.preventDefault();
    if (!rateGroup || !rateServiceId) {
      toast.error("Select a service.");
      return;
    }
    const parsedRate = Number(rateAmount);
    if (!Number.isFinite(parsedRate) || parsedRate < 0) {
      toast.error("Enter a valid rate.");
      return;
    }
    setRateSaving(true);
    const result = await savePricingAgreementAction({
      id: editingRate?.id,
      farmerGroupId: rateGroup.id,
      serviceCatalogItemId: rateServiceId,
      unit: rateUnit,
      rateInr: parsedRate,
      validFrom: rateValidFrom || null,
      validTo: rateValidTo || null,
    });
    setRateSaving(false);
    if (!result.ok) {
      toast.error(result.error.message);
      return;
    }
    toast.success(editingRate ? "Group rate updated." : "Group rate added.");
    setRateOpen(false);
    router.refresh();
  }

  async function handleDeleteRate(id: string) {
    setDeletingRateId(id);
    const result = await deletePricingAgreementAction(id);
    setDeletingRateId(null);
    if (!result.ok) {
      toast.error(result.error.message);
      return;
    }
    toast.success("Group rate removed.");
    router.refresh();
  }

  const filteredGroupVillages = React.useMemo(() => {
    const q = groupVillageQuery.trim().toLowerCase();
    if (!q) return villages;
    return villages.filter(
      (v) =>
        v.name.toLowerCase().includes(q) ||
        (v.district?.toLowerCase().includes(q) ?? false),
    );
  }, [villages, groupVillageQuery]);

  const selectedLeaderLabel = eligibleLeaders.find((f) => f.id === groupLeaderId)?.displayName;
  const selectedServiceLabel =
    catalogItems.find((c) => c.id === rateServiceId)?.name ?? catalogNames[rateServiceId];

  return (
    <>
      <PageHeader
        title="Villages & groups"
        description={`${villages.length} villages with travel time from yard and society farmer groups.`}
        crumbs={[{ label: "Customers", href: "/customers" }, { label: "Villages & groups" }]}
        actions={
          activeTab === "villages" ? (
            <Button size="sm" onClick={openCreateVillage}>
              <Plus className="size-4" />
              Add village
            </Button>
          ) : (
            <Button size="sm" onClick={openCreateGroup}>
              <Plus className="size-4" />
              Add group
            </Button>
          )
        }
      />
      <div className="erp-page-body">
        <Tabs value={activeTab} onValueChange={(v) => v && setActiveTab(v)}>
          <TabsList>
            <TabsTrigger value="villages">Villages ({villages.length})</TabsTrigger>
            <TabsTrigger value="groups">Farmer groups ({groups.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="villages" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <MapPin className="size-4" />
                  Village registry
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <ErpTable flush={villages.length === 0} className="rounded-none border-0 shadow-none">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Village</TableHead>
                        <TableHead>District</TableHead>
                        <TableHead className="text-right">Travel (min)</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {villages.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                            No villages yet. Click &ldquo;Add village&rdquo; to register your first service village.
                          </TableCell>
                        </TableRow>
                      ) : (
                        villages.map((v) => (
                          <TableRow key={v.id}>
                            <TableCell className="font-medium">{v.name}</TableCell>
                            <TableCell>{v.district ?? org.bighaDistrictLabel}</TableCell>
                            <TableCell className="text-right tabular-nums">
                              {v.travelMinutesFromYard ?? "—"}
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => openEditVillage(v)}
                              >
                                <Pencil className="mr-1.5 size-3.5" />
                                Edit
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </ErpTable>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="groups" className="mt-4 space-y-4">
            {groups.length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center text-sm text-muted-foreground">
                  No farmer groups yet. Click &ldquo;Add group&rdquo; to create a society with an existing farmer as leader.
                </CardContent>
              </Card>
            ) : (
              groups.map((g) => {
                const rates = agreements.filter((a) => a.farmerGroupId === g.id);
                const gVillages = getGroupVillageIds(g);
                return (
                  <Card key={g.id}>
                    <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <CardTitle className="flex flex-wrap items-center gap-2 text-base">
                        <Users className="size-4" />
                        {g.name}
                        {gVillages.map((vid) => {
                          const label = villageMap.get(vid);
                          return label ? (
                            <Badge key={vid} variant="outline">
                              {label}
                            </Badge>
                          ) : null;
                        })}
                        <Badge variant="secondary">
                          {membersByGroup.get(g.id) ?? 0} farmers linked
                        </Badge>
                      </CardTitle>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => openManageMembers(g)}
                        >
                          <UserCheck className="mr-1.5 size-3.5" />
                          Manage farmers
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => openCreateRate(g)}
                          disabled={catalogItems.length === 0}
                        >
                          <Plus className="mr-1.5 size-3.5" />
                          Add rate
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => openEditGroup(g)}
                        >
                          <Pencil className="mr-1.5 size-3.5" />
                          Edit
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="mb-3 text-sm text-muted-foreground">
                        Leader: {g.leaderName ?? "—"} · Discount {g.agreedDiscountBps / 100}%
                      </p>
                      <ErpTable flush={rates.length === 0} className="shadow-none">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Service</TableHead>
                              <TableHead className="text-right">Group rate</TableHead>
                              <TableHead>Valid</TableHead>
                              <TableHead className="text-right">Action</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {rates.length === 0 ? (
                              <TableRow>
                                <TableCell colSpan={4} className="text-muted-foreground">
                                  No pricing agreements on file.
                                </TableCell>
                              </TableRow>
                            ) : (
                              rates.map((a) => (
                                <TableRow key={a.id}>
                                  <TableCell>
                                    {catalogNames[a.serviceCatalogItemId] ?? a.serviceCatalogItemId}
                                  </TableCell>
                                  <TableCell className="text-right tabular-nums">
                                    ₹{a.rateInr.toLocaleString("en-IN")}/{a.unit}
                                  </TableCell>
                                  <TableCell className="text-sm text-muted-foreground">
                                    {a.validFrom ?? "—"} → {a.validTo ?? "open"}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    <div className="flex justify-end gap-1">
                                      <Button
                                        type="button"
                                        size="icon-sm"
                                        variant="ghost"
                                        aria-label="Edit group rate"
                                        onClick={() => openEditRate(g, a)}
                                      >
                                        <Pencil className="size-3.5" />
                                      </Button>
                                      <Button
                                        type="button"
                                        size="icon-sm"
                                        variant="ghost"
                                        aria-label="Delete group rate"
                                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                        disabled={deletingRateId === a.id}
                                        onClick={() => void handleDeleteRate(a.id)}
                                      >
                                        <Trash2 className="size-3.5" />
                                      </Button>
                                    </div>
                                  </TableCell>
                                </TableRow>
                              ))
                            )}
                          </TableBody>
                        </Table>
                      </ErpTable>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Add / Edit Village Dialog */}
      <Dialog open={villageOpen} onOpenChange={setVillageOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingVillage ? "Edit village" : "Add village"}</DialogTitle>
            <DialogDescription>
              Travel time from the yard is used as the default buffer when scheduling jobs.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveVillage} className="grid gap-4 py-2">
            <div className="grid gap-1.5">
              <Label htmlFor="v-name">Village name</Label>
              <Input
                id="v-name"
                value={villageName}
                onChange={(e) => setVillageName(e.target.value)}
                placeholder="e.g. Sanwer"
                required
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="v-district">District</Label>
                <Input
                  id="v-district"
                  value={villageDistrict}
                  onChange={(e) => setVillageDistrict(e.target.value)}
                  placeholder={org.bighaDistrictLabel ?? undefined}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="v-travel">Travel from yard (min)</Label>
                <Input
                  id="v-travel"
                  type="number"
                  min={0}
                  max={600}
                  step={1}
                  value={villageTravel}
                  onChange={(e) => setVillageTravel(e.target.value)}
                  placeholder="e.g. 30"
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setVillageOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={villageSaving}>
                {villageSaving ? "Saving…" : editingVillage ? "Save changes" : "Add village"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add / Edit Farmer Group Dialog */}
      <Dialog open={groupOpen} onOpenChange={setGroupOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingGroup ? "Edit farmer group" : "Add farmer group"}</DialogTitle>
            <DialogDescription>
              Select the villages covered by this society, then choose an existing farmer from those
              villages as leader.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveGroup} className="grid gap-4 py-2">
            <div className="grid gap-1.5">
              <Label htmlFor="g-name">Group name</Label>
              <Input
                id="g-name"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="e.g. Sanwer Kisan Sangh"
                required
              />
            </div>

            <div className="grid gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label>
                  Villages covered{" "}
                  <span className="font-normal text-muted-foreground">
                    ({groupVillageIds.length} selected)
                  </span>
                </Label>
                {villages.length > 0 ? (
                  <div className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      className="font-medium text-primary hover:underline"
                      onClick={() => setGroupVillageIds(villages.map((v) => v.id))}
                    >
                      Select all
                    </button>
                    {groupVillageIds.length > 0 ? (
                      <button
                        type="button"
                        className="text-muted-foreground hover:text-foreground hover:underline"
                        onClick={() => setGroupVillageIds([])}
                      >
                        Clear
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </div>
              {villages.length === 0 ? (
                <p className="rounded-lg border border-dashed px-3 py-3 text-xs text-muted-foreground">
                  No villages added yet. Add villages first in the Villages tab.
                </p>
              ) : (
                <div className="space-y-2 rounded-lg border p-2.5">
                  {villages.length > 5 ? (
                    <Input
                      value={groupVillageQuery}
                      onChange={(e) => setGroupVillageQuery(e.target.value)}
                      placeholder="Filter villages…"
                      className="h-8 text-xs"
                    />
                  ) : null}
                  <div className="grid max-h-40 grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
                    {filteredGroupVillages.length === 0 ? (
                      <p className="col-span-full py-2 text-center text-xs text-muted-foreground">
                        No matching villages.
                      </p>
                    ) : (
                      filteredGroupVillages.map((v) => {
                        const checked = groupVillageIds.includes(v.id);
                        return (
                          <label
                            key={v.id}
                            className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-muted/60"
                          >
                            <Checkbox
                              checked={checked}
                              onCheckedChange={() => toggleGroupVillage(v.id)}
                            />
                            <span className="min-w-0 flex-1 truncate">{v.name}</span>
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="g-leader">Leader (existing farmer)</Label>
                <Select
                  value={groupLeaderId}
                  onValueChange={(v) => v && setGroupLeaderId(v)}
                  disabled={eligibleLeaders.length === 0}
                >
                  <SelectTrigger id="g-leader" className="w-full">
                    <SelectValue
                      placeholder={
                        groupVillageIds.length === 0
                          ? "Select village first"
                          : "Select farmer"
                      }
                    >
                      {selectedLeaderLabel}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {eligibleLeaders.map((f) => (
                      <SelectItem key={f.id} value={f.id}>
                        {f.displayName}
                        {f.villageId && villageMap.get(f.villageId)
                          ? ` (${villageMap.get(f.villageId)})`
                          : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {groupVillageIds.length === 0 ? (
                  <p className="text-[11px] text-muted-foreground">
                    Select at least one village to see eligible farmers.
                  </p>
                ) : eligibleLeaders.length === 0 ? (
                  <p className="text-[11px] text-muted-foreground">
                    No registered farmers found in the selected village(s).
                  </p>
                ) : null}
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="g-discount">Agreed discount (%)</Label>
                <Input
                  id="g-discount"
                  type="number"
                  min={0}
                  max={100}
                  step="0.5"
                  value={groupDiscount}
                  onChange={(e) => setGroupDiscount(e.target.value)}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setGroupOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={groupSaving || groupVillageIds.length === 0 || !groupLeaderId}
              >
                {groupSaving ? "Saving…" : editingGroup ? "Save changes" : "Add group"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Manage Group Members (Village-Eligible Farmers) Dialog */}
      <Dialog open={!!membersGroup} onOpenChange={(open) => !open && setMembersGroup(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Manage farmers · {membersGroup?.name}</DialogTitle>
            <DialogDescription>
              Only registered farmers belonging to this group&apos;s village(s) are eligible to be
              allocated.
            </DialogDescription>
          </DialogHeader>
          {membersGroup ? (
            <form onSubmit={handleSaveMembers} className="grid gap-3 py-2">
              <div className="flex flex-wrap gap-1.5">
                {getGroupVillageIds(membersGroup).map((vid) => {
                  const label = villageMap.get(vid);
                  return label ? (
                    <Badge key={vid} variant="outline" className="text-xs">
                      <MapPin className="mr-1 size-3" />
                      {label}
                    </Badge>
                  ) : null;
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <Input
                  value={memberQuery}
                  onChange={(e) => setMemberQuery(e.target.value)}
                  placeholder="Search eligible farmers…"
                  className="h-9 flex-1 text-sm"
                />
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                  {selectedMemberIds.length} selected
                </span>
              </div>

              {eligibleMembers.length === 0 ? (
                <p className="rounded-lg border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
                  No eligible registered farmers found in this group&apos;s village(s).
                </p>
              ) : (
                <>
                  <div className="flex items-center justify-end gap-3 text-xs">
                    <button
                      type="button"
                      className="font-medium text-primary hover:underline"
                      onClick={() => {
                        const next = new Set(selectedMemberIds);
                        for (const f of eligibleMembers) next.add(f.id);
                        if (resolvedMembersLeaderId) next.add(resolvedMembersLeaderId);
                        setSelectedMemberIds(Array.from(next));
                      }}
                    >
                      Select all shown
                    </button>
                    <button
                      type="button"
                      className="text-muted-foreground hover:text-foreground hover:underline"
                      onClick={() =>
                        setSelectedMemberIds(
                          resolvedMembersLeaderId ? [resolvedMembersLeaderId] : [],
                        )
                      }
                    >
                      Clear members
                    </button>
                  </div>
                  <div className="max-h-72 space-y-1 overflow-y-auto rounded-lg border p-2">
                    {eligibleMembers.map((f) => {
                      const isLeader = f.id === resolvedMembersLeaderId;
                      const checked = isLeader || selectedMemberIds.includes(f.id);
                      const otherGroupName =
                        f.farmerGroupId && f.farmerGroupId !== membersGroup.id
                          ? groupNameMap.get(f.farmerGroupId)
                          : null;
                      return (
                        <label
                          key={f.id}
                          className="flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 transition-colors hover:bg-muted/60"
                        >
                          <Checkbox
                            checked={checked}
                            disabled={isLeader}
                            onCheckedChange={() => toggleMember(f.id)}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="truncate text-sm font-medium">{f.displayName}</span>
                              {isLeader ? (
                                <Badge variant="secondary" className="text-[10px]">
                                  Leader
                                </Badge>
                              ) : null}
                            </div>
                            <p className="truncate text-xs text-muted-foreground">
                              {f.villageId ? villageMap.get(f.villageId) : "—"}
                              {f.phone ? ` · ${f.phone}` : ""}
                              {otherGroupName ? ` · Currently in ${otherGroupName}` : ""}
                            </p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </>
              )}

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setMembersGroup(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={membersSaving}>
                  {membersSaving ? "Saving…" : "Save members"}
                </Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Add / Edit Pricing Agreement Dialog */}
      <Dialog open={rateOpen} onOpenChange={setRateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingRate ? "Edit group rate" : "Add group rate"}</DialogTitle>
            <DialogDescription>
              {rateGroup ? `Custom rate agreement for ${rateGroup.name}.` : ""}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveRate} className="grid gap-4 py-2">
            <div className="grid gap-1.5">
              <Label htmlFor="r-service">Service</Label>
              <Select
                value={rateServiceId}
                onValueChange={(v) => v && handleServiceChange(v)}
              >
                <SelectTrigger id="r-service" className="w-full">
                  <SelectValue placeholder="Select service">{selectedServiceLabel}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {catalogItems.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="r-rate">Group rate (₹)</Label>
                <Input
                  id="r-rate"
                  type="number"
                  min={0}
                  step="0.01"
                  value={rateAmount}
                  onChange={(e) => setRateAmount(e.target.value)}
                  required
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="r-unit">Unit</Label>
                <Select
                  value={rateUnit}
                  onValueChange={(v) => v && isPricingUnit(v) && setRateUnit(v)}
                >
                  <SelectTrigger id="r-unit" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {pricingUnits.map((u) => (
                      <SelectItem key={u} value={u} className="capitalize">
                        {u}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="r-from">Valid from</Label>
                <Input
                  id="r-from"
                  type="date"
                  value={rateValidFrom}
                  onChange={(e) => setRateValidFrom(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="r-to">Valid to</Label>
                <Input
                  id="r-to"
                  type="date"
                  value={rateValidTo}
                  onChange={(e) => setRateValidTo(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={rateSaving || !rateServiceId}>
                {rateSaving ? "Saving…" : editingRate ? "Save changes" : "Add rate"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
