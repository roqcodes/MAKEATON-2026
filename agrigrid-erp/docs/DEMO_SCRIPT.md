# AgriGrid ERP — 10-Minute Demo Script (Dharti Agri Rentals)

Walkthrough covering the full end-to-end Kharif operational flow in demo mode.

## 1. Setup (1 min)
1. Copy `.env.example` → `.env.local` (leave `NEXT_PUBLIC_AGRIGRID_DEMO_MODE=true`).
2. Run `npm install && npm run dev`.
3. Open `http://localhost:3000/login` → click **Continue to demo ERP**.

## 2. Fleet & Compatibility (2 min)
1. Open **`/fleet/machinery`** — show exact Dharti counts (**8 tractors, 5 seed drills, 2 combines, 2 straw reapers**).
2. Switch to **Compatibility matrix** tab and click a **Combine × Seed Drill** lock cell → verify hard block toast.
3. Open **`/fleet/tool-rentals`** → run **Checkout tool** wizard (`qty_available` decrements on `/fleet/tools`), then return with damage code exceeding deposit.
4. Open **`/fleet/maintenance`** — show overdue Combine C-02 (`1642 − 1560 = 82 ≥ 80 hrs`), complete WO with V-belt part consumption.
5. Open **`/fleet/breakdowns`** — log breakdown and show machine locked `DOWN` + mechanic alert feed.

## 3. Demand, Fair Queue & Rain Reschedule (3 min)
1. Open **`/bookings`** — show **3 seed-drill bookings in FIFO queue (#1, #2, #3)** with group pricing (`Bilawali Sarpanch Group`, −5%).
2. Confirm `BK-1048` → preview the generated **Hindi confirmation message**.
3. Try reordering a queued booking with a short reason (blocked) then with a proper audit reason (logged).
4. Open **`/schedule`** — show reservations with **travel buffers**, trigger a double-booking conflict on `Tractor T-01`, select 2 bookings and run **Rain reschedule (+2 days)**.
5. Open **`/operators`** — mark leave and verify schedule blocks assigning that operator.

## 4. Zero-Rated GST Billing, Partial UPI & Deferred Harvest (3 min)
1. Open **`/admin/pricing`** — confirm 0% GST farm hire rate cards.
2. Open **`/finance/invoices`** — open consolidated statement `INV-2026-0501` (2 WOs, line discounts, **0% GST** snapshot).
3. Open **`/finance/payments`** — record partial UPI payment and log a deferred post-harvest promise.
4. Open **`/finance/deposits`** — settle a held tool rental deposit (refund = deposit − deduction).
5. Open **`/finance/financing`** — show overdue Combine C-01 EMI installment and advance subsidy claim status.

## 5. Integration Webhooks & Mobile Idempotency (1 min)
```powershell
# Missed-call webhook
curl -X POST http://localhost:3000/api/integrations/missed-call `
  -H "Content-Type: application/json" `
  -H "X-AgriGrid-Integration-Key: demo-secret" `
  -d '{"phone":"9826099999"}'

# Mobile completion (send twice -> second returns 200 duplicate:true)
curl -X POST http://localhost:3000/api/mobile/v1/jobs/WO-1044/complete `
  -H "Content-Type: application/json" `
  -H "Idempotency-Key: idem-demo-001" `
  -d '{"acresCompleted":6,"meterReadingEnd":4206.5,"fuelLiters":22}'
```
