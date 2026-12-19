# Core ERP audit

Date: 19 Dec 2026. Classification against `REFACTOR.md` and the Dharti rental problem statement.

| Feature / route | Status | Class | Reason | Action | Priority |
|---|---|---|---|---|---|
| `/overview` | Live Supabase aggregates | KEEP | Single management dashboard | Keep as home | P0 |
| `/control-tower` | Overlapped overview + analytics | CONSOLIDATE | Second dashboard | Redirect to `/overview` | P0 |
| `/analytics` | Session-store reports | KEEP | Machine P&L and village receivables are mandatory | Renamed Performance under Overview | P1 |
| `/intelligence`, `/digital-twin` | Not built; nav placeholders | DEFER | Outside current ERP | Removed from nav; redirect to overview | P0 |
| `/customers`, `/fields`, `/villages` | Persisted CRUD | KEEP | Master data | Breadcrumbs under Customers | P0 |
| `/enquiries` | Persisted intake + convert | KEEP | Phone, missed call, WhatsApp channel | Placed under Bookings | P0 |
| `/bookings` recorded list | Was in-memory only | FIX | Quotes vanished on refresh and ignored farmers | Recorded tab writes Supabase `bookings` | P0 |
| `/bookings` dispatch session | In-memory rules | CONSOLIDATE | Queue, Hindi text, conflicts are real rules on a disconnected store | Kept as Dispatch session until reservations persist | P1 |
| `/schedule`, `/work-orders`, `/active-jobs` | In-memory execution | KEEP / FIX | Required lifecycle; not the database record | Remain under Operations; persist next | P0 |
| `/operators` | In-memory roster | KEEP | Availability and leave | Moved under Workforce | P1 |
| `/admin/people`, `/admin/payroll` | Persisted HR | KEEP | Staff and pay records | Workforce nav | P1 |
| `/fleet/*` | In-memory fleet workflows | KEEP | Tools, maintenance, breakdowns, parts | Stay under Fleet | P1 |
| `/finance/*` | In-memory settlement | KEEP / FIX | Invoices and payments required; not tied to recorded bookings | Stay under Finance; connect to completed jobs next | P0 |
| `/admin/services`, `/admin/pricing`, `/admin/settings` | Persisted config | KEEP | Catalogue, rates, bigha factor | Settings nav | P1 |
| `/admin/users` | Redirect to people | CONSOLIDATE | Duplicate entry | Unchanged redirect | P2 |
| `/dev/design-system` | Dev showcase | DEFER | Not an operating screen | Removed from command palette | P2 |

## Data-flow finding

Customers, fields, villages, enquiries, catalogue, and recorded bookings use Supabase. Scheduling, work orders, fleet execution, and finance mutate a browser session that starts empty. A new farmer appears in Customers and can be booked on the Recorded tab. That booking does not yet create a work order, invoice, or utilization row.

## Dependencies

Recorded booking depends on a farmer, a field owned by that farmer, and an active catalogue item. Group pricing is applied when `getActiveGroupRate` finds an agreement; otherwise the catalogue rate is stored.
