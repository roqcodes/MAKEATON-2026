"use client";

import { Activity, IndianRupee, Layers3 } from "lucide-react";

import { ErpTable } from "@/components/erp/erp-table";
import { FilterActions, FilterBar, FilterField } from "@/components/erp/filter-bar";
import { erpControlClass, FormField } from "@/components/erp/form-field";
import { PageBody, PageHeader } from "@/components/erp/page-header";
import { SearchField } from "@/components/erp/search-field";
import { Stat, StatStrip } from "@/components/erp/stat";
import { StatusBadge } from "@/components/erp/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { operationalStatuses } from "@/lib/domain/status";

export default function DesignSystemPage() {
  return (
    <div className="flex flex-1 flex-col">
      <PageHeader title="Design system showcase" />
      <PageBody>
        <Tabs defaultValue="foundation">
          <TabsList>
            <TabsTrigger value="foundation">Foundation</TabsTrigger>
            <TabsTrigger value="erp">ERP components</TabsTrigger>
            <TabsTrigger value="feedback">Feedback</TabsTrigger>
          </TabsList>
          <TabsContent value="foundation" className="flex flex-col gap-4 pt-4">
            <Card>
              <CardHeader>
                <CardTitle>Buttons & badges</CardTitle>
                <CardDescription>Emerald well behind white surfaces</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center gap-2">
                <Button>Primary</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="destructive">Destructive</Button>
                <Badge>Default</Badge>
                <Badge variant="outline">Outline</Badge>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="erp" className="flex flex-col gap-4 pt-4">
            <StatStrip>
              <Stat compact icon={Activity} tone="success" label="Fleet utilization" value="78%" />
              <Stat compact icon={IndianRupee} tone="warning" label="Receivables" value="₹4.2L" />
              <Stat compact icon={Layers3} tone="info" label="Queue depth" value="6" />
            </StatStrip>
            <FilterBar>
              <FilterField label="Search">
                <SearchField placeholder="Customer or village" />
              </FilterField>
              <FilterActions>
                <Button size="sm" variant="outline">
                  Reset
                </Button>
              </FilterActions>
            </FilterBar>
            <FormField label="Operator name">
              <Input className={erpControlClass} placeholder="Ramesh Patel" />
            </FormField>
            <ErpTable>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Field</TableHead>
                    <TableHead className="text-right">Acres</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell>West plot</TableCell>
                    <TableCell className="text-right tabular-nums">5.0</TableCell>
                    <TableCell>
                      <StatusBadge status="scheduled" />
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </ErpTable>
            <Card>
              <CardHeader>
                <CardTitle>Operational statuses</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {operationalStatuses.map((s) => (
                  <StatusBadge key={s} status={s} />
                ))}
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="feedback" className="flex flex-col gap-4 pt-4">
            <Alert>
              <AlertTitle>Information</AlertTitle>
              <AlertDescription>Rain forecast may affect dispatch for Rajoda cluster.</AlertDescription>
            </Alert>
            <div className="flex flex-col gap-2">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-24 w-full" />
            </div>
          </TabsContent>
        </Tabs>
      </PageBody>
    </div>
  );
}