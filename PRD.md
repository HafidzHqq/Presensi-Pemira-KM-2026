# PRD — Aplikasi Presensi Mahasiswa (Scan KTM)

## 1. Ringkasan
Aplikasi web untuk mencatat kehadiran mahasiswa dengan cara admin memindai **Kartu Tanda Mahasiswa (KTM)** menggunakan **kamera laptop**. Setiap mahasiswa hanya perlu absen **sekali** per sesi. Data yang disimpan cukup **NIM** dan **Nama**.

## 2. Latar Belakang & Masalah
- Presensi manual (tulis/absen satu per satu) lambat dan rawan salah.
- Admin butuh cara cepat: arahkan KTM ke kamera, kehadiran langsung tercatat.
- Tidak perlu hardware khusus — cukup laptop yang sudah ada kamera.

## 3. Tujuan & Metrik Keberhasilan
| Tujuan | Metrik |
|---|---|
| Mempercepat presensi | 1 mahasiswa tercatat < 3 detik setelah kartu terdeteksi |
| Akurasi data | NIM & nama sesuai data master, tanpa duplikasi per sesi |
| Kemudahan admin | Admin bisa buka sesi, scan, dan ekspor tanpa pelatihan khusus |

## 4. Pengguna
- **Admin** — membuka sesi presensi, memindai KTM, melihat & mengekspor rekap.
- (Opsional) **Super Admin** — mengelola data mahasiswa (NIM, nama).

## 5. Asumsi & Batasan
- KTM memiliki **barcode/QR** yang berisi **NIM** (asumsi utama).
  - Jika KTM tidak punya kode yang bisa dipindai, gunakan **input manual NIM** sebagai cadangan.
  - OCR teks KTM tidak termasuk MVP (tidak reliable untuk kartu berdesain).
- Scan memakai **kamera laptop** via browser (getUserMedia), bukan scanner USB.
- Presensi bersifat **sekali per sesi** (tidak ada jam pulang).
- Data yang disimpan: **NIM** dan **Nama** saja.

## 6. Ruang Lingkup
### 6.1 Termasuk (MVP)
- Login admin.
- Import/tambah data master mahasiswa (NIM + Nama).
- Buat & buka **sesi presensi** (mis. "Kuliah A - 3 Nov 2026").
- Scan KTM pakai kamera laptop.
- Validasi: NIM terdaftar & belum absen di sesi ini.
- Feedback visual + suara saat scan berhasil/gagal.
- Daftar kehadiran real-time untuk sesi aktif.
- Ekspor rekap ke CSV/Excel.
- Input manual NIM (fallback).

### 6.2 Tidak Termasuk (MVP)
- RFID/NFC, fingerprint, face recognition.
- Geofencing / lokasi.
- Multi-peran kompleks, notifikasi email/WA.
- Jam masuk/pulang, lembur, atau shift.
- Aplikasi mobile native (web responsive sudah cukup).

## 7. Alur Utama (User Flow)
1. Admin login.
2. Admin membuat/membuka sesi presensi.
3. Admin mengaktifkan kamera → arahkan KTM ke kamera.
4. Sistem mendeteksi QR/barcode → ambil NIM.
5. Sistem cek data master:
   - **Valid + belum absen** → tampil hijau "Berhasil: [Nama] - [NIM]", simpan, bunyi sukses.
   - **Sudah absen** → tampil kuning "Sudah absen: [Nama]".
   - **NIM tidak terdaftar** → tampil merah "NIM tidak dikenal" (+ opsi input nama baru jika diizinkan).
6. Admin menutup sesi → rekap tersimpan.
7. Admin mengekspor CSV.

## 8. Kebutuhan Fungsional
### FR-1 Autentikasi
- Login email + password untuk admin.
- Sesi login aman (cookie/JWT).

### FR-2 Data Master Mahasiswa
- CRUD mahasiswa: NIM (unik), Nama.
- Import massal dari CSV (`nim,nama`).

### FR-3 Sesi Presensi
- Buat sesi: nama sesi, tanggal, (opsional) catatan.
- Status sesi: `aktif` / `ditutup`.
- Hanya satu sesi aktif pada satu waktu (disarankan).

### FR-4 Scanner
- Gunakan kamera laptop melalui browser.
- Dukung QR dan barcode 1D.
- Deteksi berulang otomatis diabaikan dalam jendela singkat (debounce ~2 detik) untuk mencegah duplikasi akibat frame beruntun.

### FR-5 Pencatatan Kehadiran
- Simpan: `session_id`, `nim`, `nama`, `scanned_at`.
- Constraint unik `(session_id, nim)` → mencegah absen ganda.
- Tampilkan daftar kehadiran real-time (hitungan total).

### FR-6 Fallback Manual
- Kolom input NIM manual + tombol "Catat".

### FR-7 Rekap & Ekspor
- Rekap per sesi: NIM, Nama, Waktu.
- Ekspor CSV (dan/atau XLSX).

## 9. Kebutuhan Non-Fungsional
- **Performa:** hasil scan → tersimpan < 1 detik setelah kode terbaca.
- **Kompatibilitas:** Chrome/Edge terbaru di desktop; HTTPS wajib untuk akses kamera.
- **Responsif:** dapat dipakai dari layar laptop/admin.
- **Keamanan:** hanya admin terautentikasi bisa mencatat; data dilindungi (RLS jika pakai Supabase).
- **Usability:** feedback jelas (warna + teks besar + suara), bisa dipakai tanpa mouse saat scan.

## 10. Model Data
```
students
  id          uuid pk
  nim         text unique not null
  name        text not null
  created_at  timestamptz

sessions
  id          uuid pk
  title       text not null
  date        date not null
  status      text check in ('active','closed') default 'active'
  created_at  timestamptz

attendance
  id          uuid pk
  session_id  uuid fk -> sessions.id
  nim         text not null
  name        text not null
  scanned_at  timestamptz default now()
  unique (session_id, nim)

admins / auth users
  id, email, password_hash (dikelola Supabase Auth)
```

## 11. Rekomendasi Teknologi
| Layer | Pilihan | Alasan |
|---|---|---|
| Frontend | **Next.js (App Router) + TypeScript** | Cepat, SSR, mudah deploy |
| UI | **Tailwind CSS + shadcn/ui** | UI rapi & cepat |
| Scanner | **`@zxing/browser`** (QR + barcode 1D) atau `html5-qrcode` | Dukungan luas, jalan di browser |
| Backend/DB | **Supabase (Postgres + Auth)** | DB, auth, realtime, RLS tanpa bikin server sendiri |
| Deploy | **Vercel + Supabase** | Simpel, gratis untuk mulai |

> Catatan: karena akses kamera butuh HTTPS, `localhost` aman untuk development; saat deploy otomatis HTTPS.

## 12. Struktur Halaman
- `/login` — login admin
- `/` — dashboard (pilih/buat sesi)
- `/session/[id]` — halaman scan + daftar kehadiran real-time
- `/students` — kelola data mahasiswa
- `/session/[id]/report` — rekap + ekspor

## 13. Kriteria Penerimaan (Acceptance Criteria)
- [ ] Admin bisa login dan hanya admin bisa mengakses halaman scan.
- [ ] Kamera laptop bisa diaktifkan dan menampilkan preview.
- [ ] Scan KTM berisi NIM valid → kehadiran tercatat beserta nama.
- [ ] Scan kartu yang sama dua kali dalam satu sesi → ditolak dengan pesan "sudah absen".
- [ ] NIM tak terdaftar → pesan error jelas, tidak tersimpan.
- [ ] Input manual NIM berfungsi sebagai cadangan.
- [ ] Daftar kehadiran ter-update real-time dan menampilkan total.
- [ ] Rekap bisa diekspor ke CSV dengan kolom NIM, Nama, Waktu.

## 14. Risiko & Mitigasi
| Risiko | Mitigasi |
|---|---|
| KTM tidak punya QR/barcode | Sediakan input manual NIM; atau cetak label QR berisi NIM |
| Kualitas kamera/buruk cahaya | Panduan posisi + auto-retry, feedback jelas |
| Akses kamera ditolak browser | Tampilkan instruksi izin kamera + fallback manual |
| Duplikasi karena frame beruntun | Debounce + unique constraint DB |
| Data NIM salah di kartu | Validasi terhadap data master + opsi koreksi admin |

## 15. Rencana Rilis (Milestone)
1. **M1 — Fondasi:** setup Next.js + Supabase, auth, model data.
2. **M2 — Data Master:** CRUD & import mahasiswa.
3. **M3 — Scan & Presensi:** kamera, deteksi QR/barcode, pencatatan, feedback.
4. **M4 — Rekap:** daftar real-time + ekspor CSV.
5. **M5 — Polish:** validasi, fallback manual, UX & testing.

## 16. Pertanyaan Terbuka
- Apakah KTM benar-benar memiliki QR/barcode berisi NIM? (menentukan kebutuhan cetak label QR)
- Perlukah data tambahan selain NIM & Nama (kelas/jurusan)? — saat ini **tidak**.
- Apakah satu admin cukup, atau perlu banyak admin?
- Format NIM (panjang/awalan) untuk validasi input.
