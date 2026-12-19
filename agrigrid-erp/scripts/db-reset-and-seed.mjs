/**
 * Remote wipe public schema + run seed.sql (dev/staging).
 * Requires in agrigrid-erp/.env:
 *   NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
 *   SUPABASE_DB_PASSWORD=<database password from Dashboard → Settings → Database>
 *
 * Optional: DATABASE_URL= full postgres connection string (overrides constructed URL).
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import pg from "pg";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");

function loadDotEnv() {
  const envPath = path.join(root, ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m || line.trimStart().startsWith("#")) continue;
    const key = m[1];
    const val = m[2].replace(/^["']|["']$/g, "");
    if (!(key in process.env)) process.env[key] = val;
  }
}

loadDotEnv();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const ref = url.match(/https:\/\/([^.]+)\.supabase\.co/)?.[1];
const password = process.env.SUPABASE_DB_PASSWORD;
const sqlPath = path.join(root, "supabase", "scripts", "reset_and_seed.sql");

if (!fs.existsSync(sqlPath)) {
  console.error("Missing", sqlPath);
  process.exit(1);
}

const connectionString =
  process.env.DATABASE_URL ??
  (ref && password
    ? `postgresql://postgres:${encodeURIComponent(password)}@db.${ref}.supabase.co:5432/postgres`
    : undefined);

if (!connectionString) {
  console.error(
    "Set SUPABASE_DB_PASSWORD (and NEXT_PUBLIC_SUPABASE_URL) in .env, or set DATABASE_URL.",
  );
  console.error("Or run supabase/scripts/reset_and_seed.sql manually in the SQL Editor.");
  process.exit(1);
}

const sql = fs.readFileSync(sqlPath, "utf8");
const client = new pg.Client({
  connectionString,
  ssl: { rejectUnauthorized: false },
});

try {
  await client.connect();
  console.log("Connected — truncating public tables and seeding…");
  await client.query(sql);
  console.log("Done: public data reset + seed applied.");
} catch (err) {
  console.error("Failed:", err.message);
  process.exit(1);
} finally {
  await client.end();
}