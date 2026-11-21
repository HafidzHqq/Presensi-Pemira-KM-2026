/**
 * Import data master mahasiswa dari CSV ke tabel `public.students`.
 *
 * Jalankan: node scripts/import-students.mjs
 *
 * File sumber bisa diubah lewat argumen:
 *   node scripts/import-students.mjs "data/DATA_MASTER.csv"
 *
 * Script idempoten: memakai ON CONFLICT (nim) DO UPDATE, sehingga aman
 * dijalankan ulang. Mahasiswa contoh (seed) ikut dibersihkan.
 */
import fs from "node:fs";
import path from "node:path";
import Papa from "papaparse";
import { createClient, readEnv, ROOT } from "./_db-config.mjs";

const DEFAULT_FILE = path.join(
  ROOT,
  "data",
  "DATA_PEMIRA_BERSIH.xlsx - DATA_MASTER.csv"
);
const csvFile = path.resolve(ROOT, process.argv[2] || DEFAULT_FILE);
const BATCH_SIZE = 1000;

const REQUIRED_COLUMNS = ["nim", "nama_mhs", "email", "nama_prodi", "status_pemeriksaan", "jenjang", "fakultas"];

/** Format waktu lokal yang sama dengan `nowLocalSqlString()` di aplikasi. */
function nowLocalSqlString(date = new Date()) {
  const pad = (value) => String(value).padStart(2, "0");
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  );
}

function text(value) {
  return String(value ?? "").trim();
}

if (!fs.existsSync(csvFile)) {
  console.error(`✖ File CSV tidak ditemukan: ${csvFile}`);
  process.exit(1);
}

const env = readEnv();
if (!env.SUPABASE_DB_PASSWORD) {
  console.error("✖ SUPABASE_DB_PASSWORD kosong di .env");
  process.exit(1);
}

console.log(`→ Membaca ${path.relative(ROOT, csvFile)}`);
const parsed = Papa.parse(fs.readFileSync(csvFile, "utf8"), {
  header: true,
  skipEmptyLines: true,
  transformHeader: (header) => header.trim().replace(/^\uFEFF/, ""),
});

const missing = REQUIRED_COLUMNS.filter((column) => !parsed.meta.fields?.includes(column));
if (missing.length > 0) {
  console.error(`✖ Kolom CSV kurang: ${missing.join(", ")}`);
  process.exit(1);
}
if (parsed.errors.length > 0) {
  console.error(`✖ CSV gagal di-parse: ${parsed.errors[0].message}`);
  process.exit(1);
}

const byNim = new Map();
const invalid = [];
parsed.data.forEach((row, index) => {
  const nim = text(row.nim);
  const name = text(row.nama_mhs);
  if (!nim || !name) {
    invalid.push(index + 2);
    return;
  }
  byNim.set(nim, {
    nim,
    name,
    email: text(row.email) || null,
    prodi: text(row.nama_prodi) || null,
    fakultas: text(row.fakultas) || null,
    jenjang: text(row.jenjang) || null,
    status_pemeriksaan: text(row.status_pemeriksaan) || null,
  });
});

if (byNim.size === 0) {
  console.error("✖ Tidak ada baris valid untuk diimpor.");
  process.exit(1);
}
if (invalid.length > 0) {
  console.log(`⚠ ${invalid.length} baris dilewati karena NIM/Nama kosong.`);
}

const students = [...byNim.values()];
console.log(`→ ${students.length} mahasiswa valid akan di-upsert.`);

const upsertSql = `
  insert into public.students
    (nim, name, email, prodi, fakultas, jenjang, status_pemeriksaan, created_at)
  select * from unnest(
    $1::text[], $2::text[], $3::text[], $4::text[],
    $5::text[], $6::text[], $7::text[], $8::text[]
  )
  on conflict (nim) do update set
    name = excluded.name,
    email = excluded.email,
    prodi = excluded.prodi,
    fakultas = excluded.fakultas,
    jenjang = excluded.jenjang,
    status_pemeriksaan = excluded.status_pemeriksaan
`;

const client = createClient(env);
console.log(`→ Menghubungi ${env.SUPABASE_DB_HOST}:${env.SUPABASE_DB_PORT}`);
await client.connect();

try {
  await client.query("begin");

  // Data seed lama (15 NIM 220101001..220101015) diganti data master asli.
  const removed = await client.query(
    `delete from public.students s
      where s.nim like '2201010%'
        and not exists (
          select 1 from public.attendance a where a.nim = s.nim
        )`
  );
  if (removed.rowCount > 0) {
    console.log(`→ ${removed.rowCount} mahasiswa seed dummy dihapus.`);
  }

  const createdAt = nowLocalSqlString();
  let done = 0;
  for (let i = 0; i < students.length; i += BATCH_SIZE) {
    const batch = students.slice(i, i + BATCH_SIZE);
    const column = (key) => batch.map((student) => student[key]);

    await client.query(upsertSql, [
      column("nim"),
      column("name"),
      column("email"),
      column("prodi"),
      column("fakultas"),
      column("jenjang"),
      column("status_pemeriksaan"),
      batch.map(() => createdAt),
    ]);

    done += batch.length;
    if (done % 5000 === 0 || done === students.length) {
      console.log(`  ${done}/${students.length}`);
    }
  }

  await client.query("commit");

  const summary = await client.query(
    `select count(*)::int as total,
            count(*) filter (where angkatan = '2026')::int as angkatan_2026,
            count(distinct prodi)::int as prodi,
            count(distinct fakultas)::int as fakultas
       from public.students`
  );
  const row = summary.rows[0];
  console.log(
    `\n✔ Selesai: ${row.total} mahasiswa (${row.prodi} prodi, ${row.fakultas} fakultas, ${row.angkatan_2026} angkatan 2026).`
  );
} catch (error) {
  await client.query("rollback");
  console.error("✖ Import gagal:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await client.end();
}
