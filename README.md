# Presensi Pemira KM ITERA 2026

Sistem presensi dan rekapitulasi kehadiran mahasiswa untuk kegiatan **Pemira KM ITERA 2026** berbasis **Next.js (App Router)** dan **Supabase (PostgreSQL)**.

## Fitur Utama

- **Autentikasi PIN Panitia** — Login cepat menggunakan PIN (`ADMIN_PIN`) yang diamankan dengan JWT HTTP-only cookie. Mengganti nilai `ADMIN_PIN` di `.env` otomatis membatalkan sesi di seluruh perangkat.
- **Sesi Presensi & Cakupan Peserta** — Menyediakan 4 sesi tetap bawaan (*Diskusi Publik TPB, FS, FTIK, FTI*) yang dibuat otomatis oleh aplikasi serta sesi tambahan (seperti *Debat Publik*) dengan validasi kelayakan peserta S1 (TPB NIM `126...`, per fakultas, atau seluruh mahasiswa S1).
- **Terminal Scan / Input NIM Cepat** — Mendukung barcode scanner USB maupun input keyboard dengan antrean otomatis, pencegahan duplikasi presensi per sesi, serta umpan balik visual dan suara.
- **Manajemen Data Master (DPT)** — Tambah, ubah, hapus, pencarian mahasiswa, import massal CSV/Excel, dan ekspor laporan kehadiran ke Excel.
- **Layar Monitor Publik (`/monitor`)** — Tampilan real-time statistik kehadiran per angkatan yang dapat dibuka di layar proyektor/TV tanpa perlu memasukkan PIN panitia.
- **Keamanan Data Berlapis (RLS)** — Seluruh tabel dilindungi Row Level Security (RLS) berbasis header rahasia server-only (`APP_DATA_SECRET`), sehingga akses langsung dari browser dengan publishable key tetap ditolak.

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript
- **Styling & UI:** Tailwind CSS, Lucide Icons, GSAP, Canvas Confetti
- **Database:** Supabase (PostgreSQL + PostgREST + RLS)
- **Autentikasi:** `jose` (JWT HS256)
- **Data & Ekspor:** `pg`, `papaparse`, `exceljs`, `read-excel-file`, `write-excel-file`

---

## Prasyarat

Pastikan perangkat Anda sudah terpasang:

- **Node.js** versi `20+` (disarankan `22 LTS`, sesuai `Dockerfile`) dan **npm**
- Akun & proyek **Supabase** (untuk URL, Publishable Key, dan koneksi PostgreSQL Pooler)
- *(Opsional)* **Docker** & **Docker Compose** jika ingin menjalankan aplikasi via container

---

## Panduan Setup Lokal

### 1. Clone Repository & Install Dependency

```bash
git clone <url-repository>
cd Absen
npm install
```

### 2. Konfigurasi Environment Variables (`.env`)

Salin file contoh `.env.example` menjadi `.env`:

```bash
cp .env.example .env
```

Buka `.env` dan sesuaikan nilainya:

| Variabel | Wajib | Keterangan |
| --- | :---: | --- |
| `APP_PORT` | Opsional | Port aplikasi saat dijalankan via Docker Compose (default: `3000`). |
| `JWT_SECRET` | Ya | String acak panjang untuk menandatangani token sesi. Contoh generate: `openssl rand -hex 32`. |
| `ADMIN_PIN` | Ya | PIN panitia untuk login di halaman `/pin`. Mengubah PIN akan memaksa semua perangkat login ulang. |
| `NEXT_PUBLIC_SUPABASE_URL` | Ya | Project URL Supabase (`https://<project-ref>.supabase.co`). |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Ya | Publishable / Anon Key dari *Supabase Dashboard → Project Settings → API*. |
| `APP_DATA_SECRET` | Ya | Header rahasia server-only untuk policy RLS. **Diisi otomatis** oleh perintah `npm run db:secret` pada langkah 4. |
| `SUPABASE_DB_HOST` | Untuk script DB | Host pooler Postgres Supabase (mis. `aws-0-ap-southeast-1.pooler.supabase.com`). |
| `SUPABASE_DB_PORT` | Untuk script DB | Port pooler (`6543` untuk transaction mode atau `5432` untuk session mode). |
| `SUPABASE_DB_NAME` | Untuk script DB | Nama database (default: `postgres`). |
| `SUPABASE_DB_USER` | Untuk script DB | Format pooler Supabase: `postgres.<project-ref>`. |
| `SUPABASE_DB_PASSWORD` | Untuk script DB | Password database Supabase (jangan pernah di-commit ke Git). |

> **Catatan:** Kredensial `SUPABASE_DB_*` hanya dipakai oleh script lokal (`db:migrate`, `db:secret`, `db:import`) dan tidak diperlukan oleh runtime aplikasi Next.js.

### 3. Jalankan Migrasi Database

Terapkan seluruh skema tabel, view, fungsi RPC, dan policy RLS di folder `supabase/migrations/`:

```bash
npm run db:migrate
```

Script ini bersifat **idempoten** (aman dijalankan berulang kali) dan akan menerapkan secara berurutan:
1. `0001_init.sql` — Tabel `admins`, `sessions`, `students`, `attendance`, view, dan fungsi dasar.
2. `0002_lockdown.sql` — Skema `app.settings`, pembuatan secret RLS otomatis, indeks pencarian trigram, dan penguncian policy RLS.
3. `0003_session_scope.sql` — Aturan cakupan peserta (`tpb`, `fs`, `fti`, `ftik`, `all`) dan fungsi RPC per sesi.

### 4. Ambil Secret RLS ke `.env`

Setelah migrasi berhasil, jalankan perintah berikut untuk mengambil `data_secret` dari database dan menyimpannya sebagai `APP_DATA_SECRET` di file `.env` lokal Anda:

```bash
npm run db:secret
```

### 5. Import Data Master Mahasiswa (DPT)

Import data mahasiswa dari file CSV ke tabel `public.students`:

```bash
# Menggunakan path default: data/DATA_PEMIRA_BERSIH.xlsx - DATA_MASTER.csv
npm run db:import

# Atau tentukan path file CSV sendiri:
npm run db:import -- "path/ke/DATA_MASTER.csv"
```

Ketentuan file CSV untuk `npm run db:import`:
- Wajib memiliki kolom header: `nim`, `nama_mhs`, `email`, `nama_prodi`, `status_pemeriksaan`, `jenjang`, `fakultas`.
- Script bersifat idempoten (`ON CONFLICT (nim) DO UPDATE`), sehingga aman dijalankan ulang saat ada pembaruan data.
- Mahasiswa jenjang **S2** (atau NIM berawalan `2`) otomatis dilewati dan tidak dimasukkan ke DPT.
- Anda juga dapat menambah/mengimpor data mahasiswa langsung melalui antarmuka web pada halaman `/students`.

### 6. Jalankan Server Development

```bash
npm run dev
```

Buka browser dan akses:
- **Panel Panitia:** `http://localhost:3000` (akan diarahkan ke `/pin`, masukkan `ADMIN_PIN` dari `.env`)
- **Monitor Publik:** `http://localhost:3000/monitor` (dapat diakses tanpa login PIN)

> Saat aplikasi pertama kali mengakses database, 4 sesi tetap (*Diskusi Publik TPB, FS, FTIK, FTI*) akan otomatis dibuat di tabel `sessions`.

---

## Build Produksi

### Menjalankan Secara Langsung (Node.js)

```bash
npm run build
npm run start
```

### Menjalankan dengan Docker Compose

Pastikan file `.env` sudah terisi lengkap (termasuk `JWT_SECRET`, `ADMIN_PIN`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, dan `APP_DATA_SECRET`).

> **Catatan Konfigurasi Docker:** `Dockerfile` menggunakan output standalone Next.js (`.next/standalone`). Pastikan `next.config.mjs` memiliki opsi `output: "standalone"` sebelum menjalankan build Docker:
> ```js
> const nextConfig = { output: "standalone" };
> ```

Kemudian jalankan:

```bash
docker compose up -d --build
```

Untuk menghentikan container:

```bash
docker compose down
```

---

## Daftar Perintah (Scripts)

| Perintah | Deskripsi |
| --- | --- |
| `npm run dev` | Menjalankan Next.js dalam mode development. |
| `npm run build` | Melakukan kompilasi aplikasi untuk produksi. |
| `npm run start` | Menjalankan server produksi dari hasil build. |
| `npm run lint` | Menjalankan pemeriksaan ESLint. |
| `npm run db:migrate` | Menjalankan file SQL migrasi di `supabase/migrations/`. |
| `npm run db:secret` | Menyinkronkan `APP_DATA_SECRET` dari database ke `.env`. |
| `npm run db:import` | Mengimpor data master mahasiswa (CSV) ke database. |

### Menjalankan Self-Check / Pengujian

```bash
node tests/monitor-logic.test.mjs
node tests/report-logic.test.mjs
node tests/algorithms.test.mjs
```

> Catatan: `tests/algorithms.test.mjs` memverifikasi logika parsing NIM terhadap file CSV data master jika file tersebut tersedia di folder `data/`.

---

## Daftar Halaman Aplikasi

| Rute | Akses | Fungsi |
| --- | --- | --- |
| `/pin` | Publik | Halaman login PIN panitia. |
| `/` | Panitia (PIN) | Dashboard ringkasan, daftar sesi, tabel kehadiran, dan tabel DPT. |
| `/session/[id]` | Panitia (PIN) | Workstation pemindaian/input NIM dan log kehadiran real-time per sesi. |
| `/students` | Panitia (PIN) | Manajemen data master mahasiswa, import CSV/Excel, dan ekspor Excel. |
| `/monitor` | Publik | Layar monitor real-time jumlah & persentase kehadiran per angkatan. |

---

## Struktur Direktori

```text
.
├── doc/                   # Dokumen aturan cakupan peserta (TPB, FS, FTI, FTIK)
├── public/                # Aset statis (logo & background)
├── scripts/               # Script CLI server-only (migrasi, secret RLS, import CSV)
├── src/
│   ├── app/               # Next.js App Router (halaman & API route handlers)
│   ├── components/        # Komponen UI (dashboard, session, students, layout, ui)
│   ├── hooks/             # Custom React hooks (audio, debounce, statistik, auto-focus)
│   ├── lib/               # Utilitas auth, Supabase client, DB service, NIM & ekspor
│   ├── types/             # Definisi tipe TypeScript
│   ├── utils/supabase/    # Helper middleware Supabase
│   └── middleware.ts      # Proteksi rute & verifikasi cookie JWT
├── supabase/migrations/   # File SQL migrasi database
├── tests/                 # Script pengujian logika (monitor, laporan, parsing NIM)
├── .env.example           # Template variabel lingkungan
├── Dockerfile             # Image produksi multi-stage (Node 22 Alpine)
└── docker-compose.yml     # Orkestrasi container produksi
```

---

## Troubleshooting

- **Error `APP_DATA_SECRET belum diisi` atau data selalu kosong:**
  Pastikan Anda sudah menjalankan `npm run db:migrate` diikuti `npm run db:secret`, lalu restart server Next.js (`npm run dev`).
- **Gagal koneksi saat `npm run db:migrate` / `npm run db:import`:**
  Periksa kembali `SUPABASE_DB_HOST`, `SUPABASE_DB_PORT`, `SUPABASE_DB_USER` (format `postgres.<project-ref>`), dan `SUPABASE_DB_PASSWORD` pada `.env`.
- **Semua panitia tiba-tiba diminta login ulang:**
  Hal ini normal jika `ADMIN_PIN` atau `JWT_SECRET` di `.env` diubah. Masukkan PIN terbaru pada halaman `/pin`.
