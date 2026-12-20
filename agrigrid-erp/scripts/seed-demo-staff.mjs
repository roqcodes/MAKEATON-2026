/**
 * Create operator / dispatcher / mechanic Auth users + org membership.
 *
 * Requires in agrigrid-erp/.env.local:
 *   NEXT_PUBLIC_SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 *
 * Run: npm run staff:seed
 */
import { createClient } from "@supabase/supabase-js";
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function loadEnvFile(path) {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i < 0) continue;
    const key = t.slice(0, i).trim();
    let val = t.slice(i + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvFile(resolve(root, ".env"));
loadEnvFile(resolve(root, ".env.local"));

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const orgId = "a1111111-1111-4111-8111-111111111111";

const STAFF = [
  {
    email: "operator@agrigrid.com",
    password: "FieldApp2026!",
    fullName: "Ravi Operator",
    role: "operator",
    phone: "9826011111",
    empCode: "EMP-OP01",
    operatorSkills: ["seed-drill", "rotavator"],
  },
  {
    email: "dispatcher@agrigrid.com",
    password: "Dispatch2026!",
    fullName: "Sita Dispatcher",
    role: "dispatcher",
    phone: "9826022222",
    empCode: "EMP-DS01",
  },
  {
    email: "mechanic@agrigrid.com",
    password: "Workshop2026!",
    fullName: "Imran Mechanic",
    role: "mechanic",
    phone: "9826033333",
    empCode: "EMP-MC01",
  },
];

if (!url || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const admin = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function ensureAuthUser({ email, password, fullName }) {
  const { data: listed, error: listErr } = await admin.auth.admin.listUsers({ perPage: 1000 });
  if (listErr) throw listErr;
  const existing = listed.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
  if (existing) {
    const { error } = await admin.auth.admin.updateUserById(existing.id, {
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    if (error) throw error;
    return existing.id;
  }
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (error || !data.user) throw error ?? new Error(`No user returned for ${email}`);
  return data.user.id;
}

async function main() {
  console.log("Seeding demo staff (Auth + org membership)…\n");

  for (const person of STAFF) {
    const userId = await ensureAuthUser(person);
    console.log(`✓ Auth: ${person.email}`);

    const { data: member, error: memErr } = await admin
      .from("organization_members")
      .upsert(
        {
          organization_id: orgId,
          user_id: userId,
          role: person.role,
          is_active: true,
        },
        { onConflict: "organization_id,user_id" },
      )
      .select("id")
      .single();
    if (memErr) throw memErr;

    const roleDetails =
      person.role === "operator"
        ? {
            kind: "operator",
            licenceNumber: "MP09-OP-1001",
            licenceClass: "LMV",
            licenceExpiry: "2028-03-31",
            yearsExperience: 8,
            skills: person.operatorSkills,
          }
        : person.role === "dispatcher"
          ? { kind: "dispatcher", languages: ["hi", "en"], shift: "day" }
          : { kind: "mechanic", tradeCertificateNo: "IT-MP-441", specialisation: "hydraulics", yearsExperience: 6 };

    let operatorId = null;
    if (person.role === "operator") {
      const { data: opRow } = await admin
        .from("operators")
        .select("id")
        .eq("organization_id", orgId)
        .eq("display_name", person.fullName)
        .maybeSingle();
      if (opRow?.id) {
        operatorId = opRow.id;
      } else {
        const { data: created, error: opErr } = await admin
          .from("operators")
          .insert({
            organization_id: orgId,
            display_name: person.fullName,
            phone: person.phone,
            hourly_rate_inr: 180,
            skills: person.operatorSkills,
            is_active: true,
          })
          .select("id")
          .single();
        if (opErr) throw opErr;
        operatorId = created.id;
      }
    }

    const { error: empErr } = await admin.from("employees").upsert(
      {
        organization_id: orgId,
        organization_member_id: member.id,
        operator_id: operatorId,
        employee_code: person.empCode,
        full_name: person.fullName,
        email: person.email,
        phone: person.phone,
        role: person.role,
        employment_status: "active",
        joining_date: new Date().toISOString().slice(0, 10),
        role_details: roleDetails,
        onboarding_checklist: { photo: true, idProof: true, bankProof: true, drivingLicence: true },
        base_salary_inr: 15000,
        overtime_rate_inr: person.role === "operator" ? 180 : 0,
      },
      { onConflict: "organization_id,employee_code" },
    );
    if (empErr) throw empErr;

    console.log(`  role: ${person.role}  password: ${person.password}`);
  }

  console.log("\nDone. Sign in at /login with the emails above.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});