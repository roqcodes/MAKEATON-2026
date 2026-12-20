import { redirect } from "next/navigation";

/** Consolidated into `/overview` and `/analytics`. */
export default function ControlTowerRedirectPage() {
  redirect("/overview");
}