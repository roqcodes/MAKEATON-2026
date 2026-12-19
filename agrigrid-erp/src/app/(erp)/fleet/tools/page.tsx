"use client";

import * as React from "react";
import { Hammer, Plus } from "lucide-react";

import { ErpTable } from "@/components/erp/erp-table";
import { ImagePasteField } from "@/components/erp/image-paste-field";
import { Stat, StatStrip } from "@/components/erp/stat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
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
import { FleetPageShell } from "@/features/fleet/components/fleet-page-shell";
import { FleetPanel } from "@/features/fleet/components/fleet-panel";
import { useFleet } from "@/features/fleet/fleet-store";
import { formatInr } from "@/lib/domain/fleet";
import { registerToolSchema } from "@/lib/validation/fleet";

const TOOL_CATEGORIES = ["sprayer", "pump", "other"] as const;

export default function ToolsPage() {
  const { state, registerTool } = useFleet();
  const [addOpen, setAddOpen] = React.useState(false);
  const [sku, setSku] = React.useState("");
  const [name, setName] = React.useState("");
  const [category, setCategory] = React.useState<(typeof TOOL_CATEGORIES)[number]>("sprayer");
  const [qtyTotal, setQtyTotal] = React.useState("1");
  const [dailyRateInr, setDailyRateInr] = React.useState("150");
  const [defaultDepositInr, setDefaultDepositInr] = React.useState("500");
  const [formError, setFormError] = React.useState<string | null>(null);
  const [imageDataUrl, setImageDataUrl] = React.useState<string | undefined>();

  const totalUnits = state.tools.reduce((sum, t) => sum + t.qtyTotal, 0);
  const availableUnits = state.tools.reduce((sum, t) => sum + t.qtyAvailable, 0);
  const rentedUnits = totalUnits - availableUnits;

  const handleAddTool = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = registerToolSchema.safeParse({
      sku,
      name,
      category,
      qtyTotal: Number(qtyTotal),
      dailyRateInr: Number(dailyRateInr),
      defaultDepositInr: Number(defaultDepositInr),
      imageDataUrl,
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Check tool details.");
      return;
    }
    const ok = await registerTool(parsed.data);
    if (ok) {
      setSku("");
      setName("");
      setQtyTotal("1");
      setDailyRateInr("150");
      setDefaultDepositInr("500");
      setImageDataUrl(undefined);
      setFormError(null);
      setAddOpen(false);
    }
  };

  return (
    <FleetPageShell
      title="Small tools"
      actions={
        <Button variant="harvest" onClick={() => setAddOpen(true)}>
          <Plus className="mr-1.5 size-4" />
          Add tool
        </Button>
      }
    >
      <StatStrip>
        <Stat compact icon={Hammer} label="Total units" value={String(totalUnits)} />
        <Stat compact label="Available" value={String(availableUnits)} tone="success" />
        <Stat
          compact
          label="Out on rental"
          value={String(rentedUnits)}
          tone={rentedUnits > 0 ? "warning" : "default"}
        />
      </StatStrip>

      <FleetPanel title="Tool catalogue" flushBody>
        <ErpTable>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SKU</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Available</TableHead>
                <TableHead className="text-right">Daily rate</TableHead>
                <TableHead className="text-right">Deposit</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {state.tools.map((tool) => {
                const ratio = tool.qtyTotal > 0 ? tool.qtyAvailable / tool.qtyTotal : 0;
                return (
                  <TableRow key={tool.id}>
                    <TableCell className="font-mono text-xs">{tool.sku}</TableCell>
                    <TableCell className="font-medium">{tool.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {tool.category}
                      </Badge>
                    </TableCell>
                    <TableCell className="tabular-nums text-right">{tool.qtyTotal}</TableCell>
                    <TableCell className="tabular-nums text-right font-semibold">
                      {tool.qtyAvailable}
                    </TableCell>
                    <TableCell className="tabular-nums text-right">
                      {formatInr(tool.dailyRateInr)}
                    </TableCell>
                    <TableCell className="tabular-nums text-right">
                      {formatInr(tool.defaultDepositInr)}
                    </TableCell>
                    <TableCell>
                      {tool.qtyAvailable === 0 ? (
                        <Badge
                          variant="outline"
                          className="border-destructive/30 bg-destructive/10 text-destructive"
                        >
                          All out
                        </Badge>
                      ) : ratio <= 0.5 ? (
                        <Badge
                          variant="outline"
                          className="border-warning/40 bg-warning/15 text-warning-foreground"
                        >
                          Limited
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="border-success/30 bg-success/15 text-success"
                        >
                          In stock
                        </Badge>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </ErpTable>
      </FleetPanel>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Add tool to catalogue</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddTool} className="grid gap-4 py-2">
            {formError ? (
              <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {formError}
              </p>
            ) : null}
            <ImagePasteField
              label="Tool photo"
              value={imageDataUrl}
              onChange={setImageDataUrl}
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="tool-sku">SKU</Label>
                <Input
                  id="tool-sku"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="e.g. SPR-12L"
                  className="rounded-xl font-mono text-sm"
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="tool-cat">Category</Label>
                <Select
                  value={category}
                  onValueChange={(v) => v && setCategory(v as (typeof TOOL_CATEGORIES)[number])}
                >
                  <SelectTrigger id="tool-cat" className="rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TOOL_CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c} className="capitalize">
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="tool-name">Name</Label>
              <Input
                id="tool-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Knapsack sprayer 12L"
                className="rounded-xl"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="grid gap-1.5">
                <Label htmlFor="tool-qty">Units in stock</Label>
                <Input
                  id="tool-qty"
                  type="number"
                  min={1}
                  value={qtyTotal}
                  onChange={(e) => setQtyTotal(e.target.value)}
                  className="rounded-xl"
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="tool-rate">Daily rate (₹)</Label>
                <Input
                  id="tool-rate"
                  type="number"
                  min={0}
                  step={10}
                  value={dailyRateInr}
                  onChange={(e) => setDailyRateInr(e.target.value)}
                  className="rounded-xl"
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="tool-dep">Deposit (₹)</Label>
                <Input
                  id="tool-dep"
                  type="number"
                  min={0}
                  step={50}
                  value={defaultDepositInr}
                  onChange={(e) => setDefaultDepositInr(e.target.value)}
                  className="rounded-xl"
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="harvest">
                Save tool
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </FleetPageShell>
  );
}