/** Development seed metrics mirroring Dharti Agri Rentals scenario (fictional names). */

export const overviewMetrics = {
  activeBookings: 24,
  machinesUtilized: "78%",
  villageReceivables: "₹4.2L",
  operatorsOnDuty: 8,
  openEnquiries: 11,
  toolRentalsOverdue: 3,
} as const;

export const utilizationByMachine = [
  { name: "Tractor T-03", hours: 42, utilization: 84 },
  { name: "Combine C-01", acres: 28, utilization: 72 },
  { name: "Seed drill SD-02", acres: 35, utilization: 91 },
  { name: "Rotavator R-05", hours: 18, utilization: 45 },
];

export const receivablesByVillage = [
  { village: "Bilawali", amount: 82000 },
  { village: "Rajoda", amount: 64000 },
  { village: "Jhalaria", amount: 51000 },
  { village: "Pipliyahans", amount: 47000 },
  { village: "Betma", amount: 39000 },
];

export const scheduleQueue = [
  {
    id: "BK-1042",
    farmer: "Rajesh P.",
    village: "Bilawali",
    service: "Seed drill",
    acres: 2.4,
    status: "queued" as const,
    position: 3,
  },
  {
    id: "BK-1045",
    farmer: "Sarpanch group",
    village: "Rajoda",
    service: "Rotavator",
    acres: 18,
    status: "scheduled" as const,
    position: 1,
  },
  {
    id: "BK-1039",
    farmer: "Meena S.",
    village: "Jhalaria",
    service: "Combine",
    acres: 3.1,
    status: "in_progress" as const,
    position: 0,
  },
];

export const operationalAlerts = [
  {
    title: "Harvester C-02 service overdue",
    detail: "Last service 82 engine hours ago (threshold 80).",
    severity: "warning" as const,
  },
  {
    title: "3 tool rentals overdue",
    detail: "Battery sprayer with Vijay K. — 4 days late.",
    severity: "danger" as const,
  },
  {
    title: "Rain window — reschedule risk",
    detail: "50 mm forecast may shift 6 seed-drill bookings.",
    severity: "info" as const,
  },
];