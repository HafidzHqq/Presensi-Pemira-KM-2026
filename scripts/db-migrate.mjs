/**
 * Menerapkan file SQL di `supabase/migrations/` ke database Supabase.
 *
 * Jalankan: node scripts/db-migrate.mjs
 *
 * Script ini idempoten — seluruh DDL memakai `if not exists` /
 * `create or replace`, jadi aman dijalankan berulang.
 */
import fs from "node:fs";
import path from "node:path";
import { createClient, readEnv, ROOT } from "./_db-config.mjs";

const env = readEnv();
if (!env.SUPABASE_DB_PASSWORD) {
  console.error("✖ SUPABASE_DB_PASSWORD kosong di .env");
  process.exit(1);
}

const migrationsDir = path.join(ROOT, "supabase", "migrations");
if (!fs.existsSync(migrationsDir)) {
  console.error("✖ Folder supabase/migrations tidak ditemukan.");
  process.exit(1);
}

const files = fs
  .readdirSync(migrationsDir)
  .filter((f) => f.endsWith(".sql"))
  .sort();

if (files.length === 0) {
  console.error("✖ Tidak ada file .sql di supabase/migrations.");
  process.exit(1);
}

console.log(`→ Menghubungi ${env.SUPABASE_DB_HOST}:${env.SUPABASE_DB_PORT}`);
const client = createClient(env);
await client.connect();

try {
  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
    process.stdout.write(`→ Menerapkan ${file} ... `);
    await client.query(sql);
    console.log("ok");
  }

  const tables = await client.query(
    `select table_name from information_schema.tables
      where table_schema = 'public' and table_type = 'BASE TABLE'
      order by 1`
  );
  const views = await client.query(
    `select table_name from information_schema.views
      where table_schema = 'public' order by 1`
  );
  const fns = await client.query(
    `select routine_name from information_schema.routines
      where routine_schema = 'public' order by 1`
  );

  console.log("\n✔ Tabel   :", tables.rows.map((r) => r.table_name).join(", ") || "(none)");
  console.log("✔ View    :", views.rows.map((r) => r.table_name).join(", ") || "(none)");
  console.log("✔ Fungsi  :", fns.rows.map((r) => r.routine_name).join(", ") || "(none)");
} finally {
  await client.end();
}
