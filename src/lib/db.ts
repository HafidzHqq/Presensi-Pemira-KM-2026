import bcrypt from "bcryptjs";
import { getSupabaseServerClient } from "./supabase";
import { getNowWibString, getTodayWibDateString } from "./date-utils";

export interface Student {
  id: string;
  nim: string;
  name: string;
  created_at: string;
  /** Kolom data master (opsional). */
  email?: string | null;
  prodi?: string | null;
  fakultas?: string | null;
  jenjang?: string | null;
  status_pemeriksaan?: string | null;
  /** Generated column di Postgres — turunan dari `getAngkatanFromNim()`. */
  angkatan?: string;
}

export interface Session {
  id: string;
  title: string;
  date: string;
  note: string | null;
  status: "active" | "closed";
  created_at: string;
  total_attendance?: number;
  /** Sesi bawaan sistem: tidak bisa dihapus, hanya bisa ditutup/dibuka. */
  locked?: boolean;
  /** Urutan tampil untuk sesi terkunci (kecil di atas). */
  sort_order?: number | null;
}

export interface Attendance {
  id: string;
  session_id: string;
  nim: string;
  name: string;
  scanned_at: string;
  /** Diisi dari data master mahasiswa saat dibaca, bukan kolom tabel attendance. */
  prodi?: string | null;
  angkatan?: string | null;
  fakultas?: string | null;
}

export interface Admin {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  created_at: string;
}

/**
 * Sesi tetap bawaan sistem. Tidak bisa dihapus lewat API maupun UI —
 * hanya bisa ditutup / dibuka kembali.
 */
export const LOCKED_SESSIONS: ReadonlyArray<{
  id: string;
  title: string;
  note: string;
  sort_order: number;
}> = [
  {
    id: "session-fixed-tpb",
    title: "Diskusi Publik TPB",
    note: "Sesi tetap Pemira KM ITERA 2026 — Diskusi Publik TPB",
    sort_order: 1,
  },
  {
    id: "session-fixed-fs",
    title: "Diskusi Publik FS",
    note: "Sesi tetap Pemira KM ITERA 2026 — Diskusi Publik FS",
    sort_order: 2,
  },
  {
    id: "session-fixed-ftik",
    title: "Diskusi Publik FTIK",
    note: "Sesi tetap Pemira KM ITERA 2026 — Diskusi Publik FTIK",
    sort_order: 3,
  },
  {
    id: "session-fixed-fti",
    title: "Diskusi Publik FTI",
    note: "Sesi tetap Pemira KM ITERA 2026 — Diskusi Publik FTI",
    sort_order: 4,
  },
];

export const LOCKED_SESSION_IDS: ReadonlySet<string> = new Set(
  LOCKED_SESSIONS.map((session) => session.id)
);

/** True bila sesi tidak boleh dihapus (sesi tetap bawaan sistem). */
export function isLockedSession(session: { id: string; locked?: boolean | null }): boolean {
  return session.locked === true || LOCKED_SESSION_IDS.has(session.id);
}

/**
 * Nama tabel Postgres. Dipertahankan sebagai konstanta supaya pemakaiannya
 * di seluruh `db-service.ts` tetap terbaca dan mudah diaudit.
 */
export const COLLECTIONS = {
  admins: "admins",
  students: "students",
  sessions: "sessions",
  attendance: "attendance",
  sessionsWithCounts: "sessions_with_counts",
} as const;

/**
 * PostgREST membatasi jumlah baris per request. Data master berisi puluhan
 * ribu mahasiswa, jadi setiap pembacaan daftar harus dipaginasi — kalau tidak,
 * hanya 1000 baris pertama yang terbaca.
 */
export const PAGE_SIZE = 1000;

export interface SelectOptions {
  columns?: string;
  /** Filter kesetaraan sederhana. */
  eq?: Record<string, string>;
  /** Urutan utama; `secondary` membuat paginasi tetap stabil. */
  order?: { column: string; ascending?: boolean };
  secondary?: { column: string; ascending?: boolean };
  /** Batasi jumlah baris (satu request, tanpa paginasi). */
  limit?: number;
}

/** Ambil seluruh baris dari sebuah tabel/view, dipaginasi otomatis. */
export async function selectAllRows<T>(
  table: string,
  options: SelectOptions = {}
): Promise<T[]> {
  const supabase = getSupabaseServerClient();
  const columns = options.columns ?? "*";

  const applyFilters = <Q>(query: Q): Q => {
    let result = query as any;
    if (options.eq) {
      for (const [key, value] of Object.entries(options.eq)) {
        result = result.eq(key, value);
      }
    }
    if (options.order) {
      result = result.order(options.order.column, {
        ascending: options.order.ascending ?? false,
      });
    }
    return result as Q;
  };

  // Mode terbatas: cukup satu request.
  if (options.limit !== undefined) {
    const query = applyFilters(supabase.from(table).select(columns));
    const { data, error } = await query.limit(options.limit);
    if (error) throw new Error(error.message);
    return (data ?? []) as T[];
  }

  const rows: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const query = applyFilters(supabase.from(table).select(columns))
      .order(options.secondary?.column ?? "id", {
        ascending: options.secondary?.ascending ?? false,
      });
    const { data, error } = await query.range(from, from + PAGE_SIZE - 1);
    if (error) throw new Error(error.message);

    const batch = (data ?? []) as T[];
    rows.push(...batch);
    if (batch.length < PAGE_SIZE) break;
  }

  return rows;
}

/** Ambil satu baris berdasarkan primary key, `null` bila tidak ditemukan. */
export async function getRowById<T>(table: string, id: string): Promise<T | null> {
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from(table)
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as T) ?? null;
}

/** Hapus satu baris berdasarkan primary key. */
export async function deleteRowById(table: string, id: string): Promise<void> {
  const supabase = getSupabaseServerClient();
  const { error } = await supabase.from(table).delete().eq("id", id);
  if (error) throw new Error(error.message);
}

/**
 * Format waktu WIB (`Asia/Jakarta`) `YYYY-MM-DD HH:MM:SS`, tidak bergantung
 * pada zona waktu OS server.
 */
export function nowLocalSqlString(date: Date = new Date()): string {
  return getNowWibString(date);
}

/** Format tanggal WIB (`Asia/Jakarta`) `YYYY-MM-DD`. */
export function todayLocalDateString(date: Date = new Date()): string {
  return getTodayWibDateString(date);
}

let seedPromise: Promise<void> | null = null;
let isSeeded = false;

/** Seed awal hanya sekali per proses, dan hanya bila tabel masih kosong. */
export function ensureSeeded(): Promise<void> {
  if (isSeeded) return Promise.resolve();
  if (!seedPromise) {
    seedPromise = seedInitialData()
      .then(() => {
        isSeeded = true;
      })
      .catch((error) => {
        // Reset agar percobaan berikutnya masih bisa mencoba lagi.
        seedPromise = null;
        throw error;
      });
  }
  return seedPromise;
}

async function isTableEmpty(table: string): Promise<boolean> {
  const supabase = getSupabaseServerClient();
  const { count, error } = await supabase
    .from(table)
    .select("id", { count: "exact", head: true });
  if (error) throw new Error(error.message);
  return (count ?? 0) === 0;
}

/**
 * Pastikan 4 sesi tetap selalu ada dan bertanda `locked`.
 * Aman dipanggil berulang — hanya menulis bila baris belum ada / belum sesuai.
 */
async function ensureLockedSessions(): Promise<void> {
  const supabase = getSupabaseServerClient();
  const now = nowLocalSqlString();
  const today = todayLocalDateString();

  for (const fixed of LOCKED_SESSIONS) {
    const { data, error: readError } = await supabase
      .from(COLLECTIONS.sessions)
      .select("id, locked, sort_order")
      .eq("id", fixed.id)
      .maybeSingle();
    if (readError) throw new Error(readError.message);

    if (!data) {
      const { error } = await supabase.from(COLLECTIONS.sessions).insert({
        id: fixed.id,
        title: fixed.title,
        date: today,
        note: fixed.note,
        status: "active",
        created_at: now,
        locked: true,
        sort_order: fixed.sort_order,
      });
      if (error) throw new Error(error.message);
      continue;
    }

    if (data.locked !== true || data.sort_order !== fixed.sort_order) {
      const { error } = await supabase
        .from(COLLECTIONS.sessions)
        .update({ locked: true, sort_order: fixed.sort_order })
        .eq("id", fixed.id);
      if (error) throw new Error(error.message);
    }
  }
}

async function seedInitialData(): Promise<void> {
  const supabase = getSupabaseServerClient();

  if (await isTableEmpty(COLLECTIONS.admins)) {
    const { error } = await supabase.from(COLLECTIONS.admins).insert({
      email: "admin@presensi.ac.id",
      password_hash: bcrypt.hashSync("admin123", 10),
      name: "Administrator Utama",
      created_at: nowLocalSqlString(),
    });
    if (error) throw new Error(error.message);
  }

  // Data mahasiswa tidak di-seed lagi: sumber resminya adalah data master yang
  // diimpor lewat `npm run db:import`.

  // Pastikan mahasiswa S2 (Magister) tidak pernah masuk ke DPT Pemira KM ITERA.
  await supabase.from(COLLECTIONS.students).delete().eq("jenjang", "S2");
  await supabase.from(COLLECTIONS.students).delete().like("nim", "22510%");
  await supabase.from(COLLECTIONS.students).delete().like("nim", "22610%");

  // Sesi tetap: selalu dipastikan ada, walau tabel sesi sudah berisi data lain.
  await ensureLockedSessions();
}
