/**
 * Downloads all 12 Canvas HTML files for AgriGrid Mobile Stitch project.
 * Requires: npx @google/stitch login OR STITCH_API_KEY
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const PROJECT_ID = "17922696477325583687";
const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, "docs", "stitch", "screens");

const FILES = [
  "screens/01-welcome-language/WelcomeAndLanguage.html",
  "screens/02-personalized-home/PersonalizedHome.html",
  "screens/03-equipment-discovery/EquipmentDiscovery.html",
  "screens/04-equipment-details/EquipmentDetails.html",
  "screens/05-booking-confirmation/BookingConfirmation.html",
  "screens/06-ai-assistant/AIAssistant.html",
  "screens/07-ai-booking-summary/AIBookingSummary.html",
  "screens/08-my-farm/MyFarm.html",
  "screens/09-field-details/FieldDetails.html",
  "screens/10-crop-lifecycle/CropLifecycle.html",
  "screens/11-seasonal-package/SeasonalPackage.html",
  "screens/12-booking-details/BookingDetails.html",
];

fs.mkdirSync(OUT, { recursive: true });

const args = [
  "@google/stitch",
  "batch-get",
  "file",
  ...FILES,
  "--project",
  PROJECT_ID,
  "--json",
];

const npx = process.platform === "win32" ? "npx.cmd" : "npx";
const raw = execFileSync(npx, args, {
  cwd: ROOT,
  encoding: "utf8",
  stdio: ["pipe", "pipe", "inherit"],
  shell: process.platform === "win32",
});

const payload = JSON.parse(raw);
if (!payload.success) {
  console.error(payload.error?.message ?? "Stitch batch-get failed");
  process.exit(1);
}

const items =
  payload.data?.items ??
  (Array.isArray(payload.data) ? payload.data : null) ??
  payload.files ??
  [];

for (const item of items) {
  const rel = item.path ?? item.name;
  const content = item.content ?? item.data;
  if (!rel || content == null) continue;
  const dest = path.join(OUT, rel.replace(/^screens\//, ""));
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, content, "utf8");
  console.log("wrote", dest);
}

console.log("Done. HTML under docs/stitch/screens/");