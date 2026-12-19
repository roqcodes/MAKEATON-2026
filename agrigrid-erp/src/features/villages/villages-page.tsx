"use client";

import { useMemo } from "react";
import { MapPin, Users } from "lucide-react";

import { ErpTable } from "@/components/erp/erp-table";
import { PageHeader } from "@/components/erp/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Customer, FarmerGroup, PricingAgreement, Village } from "@/lib/domain/customers/types";
import type { OrgContext } from "@/lib/services/org";
type VillagesPageProps = {
  villages: Village[];
  groups: FarmerGroup[];
  agreements: PricingAgreement[];
  customers: Customer[];
  catalogNames: Record<string, string>;
  org: OrgContext;
};

export function VillagesPage({
  villages,
  groups,
  agreements,
  customers,
  catalogNames,
  org,
}: VillagesPageProps) {
  const membersByGroup = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of customers) {
      if (c.farmerGroupId) {
        map.set(c.farmerGroupId, (map.get(c.farmerGroupId) ?? 0) + 1);
      }
    }
    return map;
  }, [customers]);

  const villageMap = useMemo(() => new Map(villages.map((v) => [v.id, v.name])), [villages]);

  return (
    <>
      <PageHeader
        title="Villages & groups"
        description={`${villages.length} villages near Indore with travel minutes from yard. Farmer groups carry seasonal pricing for Phase 02 quotes.`}
        crumbs={[{ label: "Customers & demand", href: "/villages" }, { label: "Villages & groups" }]}
      />
      <div className="erp-page-body">
        <Tabs defaultValue="villages">
          <TabsList>
            <TabsTrigger value="villages">Villages</TabsTrigger>
            <TabsTrigger value="groups">Farmer groups</TabsTrigger>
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
                <ErpTable flush className="rounded-none border-0 shadow-none">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Village</TableHead>
                      <TableHead>District</TableHead>
                      <TableHead className="text-right">Travel (min)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {villages.map((v) => (
                      <TableRow key={v.id}>
                        <TableCell className="font-medium">{v.name}</TableCell>
                        <TableCell>{v.district ?? org.bighaDistrictLabel}</TableCell>
                        <TableCell className="text-right tabular-nums">
                          {v.travelMinutesFromYard ?? "—"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                </ErpTable>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="groups" className="mt-4 space-y-4">
            {groups.map((g) => {
              const rates = agreements.filter((a) => a.farmerGroupId === g.id);
              return (
                <Card key={g.id}>
                  <CardHeader>
                    <CardTitle className="flex flex-wrap items-center gap-2 text-base">
                      <Users className="size-4" />
                      {g.name}
                      {g.villageId ? (
                        <Badge variant="outline">{villageMap.get(g.villageId)}</Badge>
                      ) : null}
                      <Badge variant="secondary">
                        {membersByGroup.get(g.id) ?? 0} farmers linked
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="mb-3 text-sm text-muted-foreground">
                      Leader: {g.leaderName ?? "—"} · Discount {g.agreedDiscountBps / 100}%
                    </p>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Service</TableHead>
                          <TableHead className="text-right">Group rate</TableHead>
                          <TableHead>Valid</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {rates.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={3} className="text-muted-foreground">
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
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              );
            })}
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}
