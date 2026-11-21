/**
 * Helper koneksi Postgres + pembaca `.env` untuk script server-only.
 * Nilai kredensial TIDAK pernah di-log dan TIDAK pernah ditulis ke kode klien.
 */
import { Client } from "pg";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");

/** Parser `.env` minimalis (tidak memakai dotenv agar tidak menambah dependency). */
export function readEnv(file = path.join(ROOT, ".env")) {
  const map = {};
  if (!fs.existsSync(file)) return map;
  for (const rawLine of fs.readFileSync(file, "utf8").split("\n")) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    map[key] = value;
  }
  return map;
}

export function createClient(env = readEnv()) {
  const password = env.SUPABASE_DB_PASSWORD;
  if (!password) {
    throw new Error(
      "SUPABASE_DB_PASSWORD belum diisi di .env — script ini hanya boleh dijalankan di mesin lokal."
    );
  }

  return new Client({
    host: env.SUPABASE_DB_HOST,
    port: Number(env.SUPABASE_DB_PORT || 5432),
    user: env.SUPABASE_DB_USER,
    password,
    database: env.SUPABASE_DB_NAME || "postgres",
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 15_000,
  });
}

/** Jalankan satu blok SQL panjang (aman untuk file migration). */
export async function runSql(client, sql) {
  await client.query(sql);
}

export { ROOT };
