import { NextResponse } from "next/server";

export async function GET() {
  const demoJobs = [
    {
      id: "WO-1044",
      bookingNo: "BK-1044",
      customerName: "Rajesh Patidar",
      village: "Bilawali",
      service: "Seed Drill",
      areaAcres: 6,
      machine: "Tractor T-01",
      status: "assigned",
    },
    {
      id: "WO-1046",
      bookingNo: "BK-1046",
      customerName: "Indore Agro Trading Co.",
      village: "Betma",
      service: "Combine Harvester",
      areaAcres: 22,
      machine: "Combine C-01",
      status: "in_progress",
    },
  ];

  return NextResponse.json({ ok: true, data: demoJobs });
}
