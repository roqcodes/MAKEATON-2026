"use client";

import { MetricCard } from "@/components/erp/metric-card";
import { PageHeader } from "@/components/erp/page-header";
import { StatusBadge } from "@/components/erp/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { operationalStatuses } from "@/lib/domain/status";

export default function DesignSystemPage() {
  return (
    <>
      <PageHeader
        title="Design system showcase"
        description="Development-only reference for shared AgriGrid ERP components. Feature pages must reuse these primitives."
        crumbs={[
          { label: "Development", href: "/dev/design-system" },
          { label: "Design system" },
        ]}
      />
      <div className="flex flex-col gap-8 p-4 md:p-6">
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
                <CardDescription>Forest primary #164E3C on canvas #F6F7F4</CardDescription>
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
            <Card>
              <CardHeader>
                <CardTitle>Form controls</CardTitle>
              </CardHeader>
              <CardContent className="grid max-w-md gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="demo">Field label</Label>
                  <Input id="demo" placeholder="Operator name" />
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="erp" className="flex flex-col gap-4 pt-4">
            <div className="grid gap-4 md:grid-cols-3">
              <MetricCard label="Fleet utilization" value="78%" hint="Season to date" />
              <MetricCard
                label="Receivables"
                value="₹4.2L"
                trend={{ label: "↓ 12% vs last week", positive: true }}
              />
              <MetricCard label="Queue depth" value="6" hint="Seed drill — Kharif window" />
            </div>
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
      </div>
    </>
  );
}