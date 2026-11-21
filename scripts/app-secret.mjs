/**
 * Ambil/masukkan APP_DATA_SECRET dari database lalu simpan ke `.env` lokal.
 *
 * Jalankan setelah `npm run db:migrate`:
 *   node scripts/app-secret.mjs
 *
 * Secret tidak pernah dicetak ke terminal dan tidak masuk ke repository
 * (`.env` sudah diabaikan git).
 */
import fs from "node:fs";
import path from "node:path";
import { createClient, readEnv, ROOT } from "./_db-config.mjs";

const env = readEnv();
const client = createClient(env);
await client.connect();

try {
  const result = await client.query(
    `select value from app.settings where key = 'data_secret'`
  );
  const secret = result.rows[0]?.value;
  if (!secret) {
    throw new Error("Secret belum ada. Jalankan npm run db:migrate dulu.");
  }

  const envPath = path.join(ROOT, ".env");
  const original = fs.existsSync(envPath) ? fs.readFileSync(envPath, "utf8") : "";
  const line = `APP_DATA_SECRET=${secret}`;
  const hasKey = /^APP_DATA_SECRET=/m.test(original);
  const updated = hasKey
    ? original.replace(/^APP_DATA_SECRET=.*$/m, line)
    : `${original.trimEnd()}\n${line}\n`;

  fs.writeFileSync(envPath, updated, "utf8");
  console.log("✔ APP_DATA_SECRET tersimpan di .env (server-only).");
} finally {
  await client.end();
}
