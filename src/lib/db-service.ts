import crypto from "node:crypto";
import {
  ensureSeeded,
  deleteRowById,
  isLockedSession,
  nowLocalSqlString,
  PAGE_SIZE,
  selectAllRows,
  COLLECTIONS,
  type Admin,
  type Attendance,
  type Session,
  type Student,
} from "./db";
import { getSupabaseServerClient } from "./supabase";
import { getNowWibString, formatWibTimeHHmm } from "./date-utils";
import {
  getProdiFromNim,
  getAngkatanFromNim,
  getFakultasFromNim,
  getJenjangFromNim,
  isS2Nim,
  UNKNOWN_PRODI,
  UNKNOWN_ANGKATAN,
} from "./nim-utils";

export interface AttendanceResult {
  status:
    | "success"
    | "already_attended"
    | "not_found"
    | "not_eligible"
    | "session_closed"
    | "error";
  message: string;
  student?: {
    nim: string;
    name: string;
  };
  attendance?: Attendance;
}

/** Cache singkat daftar mahasiswa untuk endpoint agregat (monitor/stats). */
const STUDENT_LIST_TTL_MS = 15_000;

/** PostgREST menerima banyak baris per request, tapi tetap dibatasi agar URL tidak kepanjangan. */
const WRITE_CHUNK_SIZE = 500;

/** Import kehadiran: baris per INSERT (dikirim lewat body, bukan URL) & jumlah request paralel. */
const IMPORT_INSERT_CHUNK = 1000;
const IMPORT_CONCURRENCY = 4;

const SCOPE_LABELS = {
  tpb: "TPB (NIM 126)",
  fs: "FS",
  fti: "FTI",
  ftik: "FTIK",
} as const;

const FIXED_SESSION_SCOPE_MAP: Record<string, keyof typeof SCOPE_LABELS> = {
  "session-fixed-tpb": "tpb",
  "session-fixed-fs": "fs",
  "session-fixed-fti": "fti",
  "session-fixed-ftik": "ftik",
};

function getStudentScopeLabel(student: Student): string {
  if (student.nim.startsWith("126")) {
    return "TPB (NIM 126)";
  }
  return student.fakultas || getFakultasFromNim(student.nim) || "Fakultas lain";
}

let studentCache: { data: Student[]; expiresAt: number } | null = null;

// ----------------- HELPERS -----------------

function sortByNim<T extends { nim: string }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => a.nim.localeCompare(b.nim, "id"));
}

/** Sesi tetap (locked) tampil lebih dulu sesuai sort_order, sisanya terbaru dulu. */
function sortSessionsNewestFirst(sessions: Session[]): Session[] {
  return [...sessions].sort((a, b) => {
    const aLocked = isLockedSession(a) ? 1 : 0;
    const bLocked = isLockedSession(b) ? 1 : 0;
    if (aLocked !== bLocked) return bLocked - aLocked;
    if (aLocked && bLocked) {
      return (a.sort_order ?? 99) - (b.sort_order ?? 99);
    }
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return (b.created_at || "").localeCompare(a.created_at || "");
  });
}

/** Setara ORDER BY scanned_at DESC. */
function sortAttendanceNewestFirst(rows: Attendance[]): Attendance[] {
  return [...rows].sort((a, b) =>
    (b.scanned_at || "").localeCompare(a.scanned_at || "")
  );
}

/** `count(*)` dari Postgres dikembalikan PostgREST sebagai string. */
function withTotalAttendance<T extends Session>(session: T): T & { total_attendance: number } {
  return { ...session, total_attendance: Number(session.total_attendance ?? 0) };
}

async function countRows(table: string, eq?: Record<string, string>): Promise<number> {
  const supabase = getSupabaseServerClient();
  let query: any = supabase.from(table).select("id", { count: "exact", head: true });
  if (eq) {
    for (const [column, value] of Object.entries(eq)) {
      query = query.eq(column, value);
    }
  }
  const { count, error } = await query;
  if (error) throw new Error(error.message);
  return count ?? 0;
}

async function getAllStudents(): Promise<Student[]> {
  return sortByNim(
    await selectAllRows<Student>(COLLECTIONS.students, {
      order: { column: "nim", ascending: true },
      secondary: { column: "id", ascending: true },
    })
  );
}

async function getAllStudentsCached(): Promise<Student[]> {
  const now = Date.now();
  if (studentCache && studentCache.expiresAt > now) {
    return studentCache.data;
  }
  const students = await getAllStudents();
  studentCache = { data: students, expiresAt: now + STUDENT_LIST_TTL_MS };
  return students;
}

function invalidateStudentCache(): void {
  studentCache = null;
  invalidateDptCount();
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "23505"
  );
}

function chunk<T>(rows: T[], size: number): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < rows.length; i += size) {
    result.push(rows.slice(i, i + size));
  }
  return result;
}

// ----------------- STUDENTS -----------------

/** Daftar seluruh mahasiswa tanpa cache (untuk halaman data master). */
export async function listAllStudents(): Promise<Student[]> {
  await ensureSeeded();
  return getAllStudents();
}

/** Daftar mahasiswa dari cache singkat, dipakai perhitungan agregat monitor/dashboard. */
export async function listAllStudentsCached(): Promise<Student[]> {
  await ensureSeeded();
  return getAllStudentsCached();
}

// ----------------- ADMIN / AUTH -----------------
export async function findAdminByEmail(email: string): Promise<Admin | null> {
  await ensureSeeded();
  const target = email.trim().toLowerCase();
  if (!target) return null;

  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from(COLLECTIONS.admins)
    .select("*")
    .eq("email", target)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Admin) ?? null;
}

export async function findAdminById(id: string): Promise<Admin | null> {
  await ensureSeeded();
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from(COLLECTIONS.admins)
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Admin) ?? null;
}

// ----------------- STUDENTS -----------------

/**
 * Karakter yang dipakai PostgREST sebagai sintaks filter (`or`, `ilike`,
 * wildcard) dibuang agar query pengguna tidak bisa merusak grammar filter.
 */
function sanitizeFilterValue(value: string): string {
  return value.replace(/[\\%,.()"]/g, "").trim();
}

/**
 * Pencarian + pagination di database. Hanya baris yang diminta yang dikirim
 * ke server/browser — tidak pernah menarik seluruh data master 21.000+ baris.
 */
export async function queryStudents(
  search?: string,
  limit = 100,
  offset = 0,
  sessionId?: string
): Promise<{ rows: Student[]; total: number }> {
  await ensureSeeded();
  const supabase = getSupabaseServerClient();
  const needle = sanitizeFilterValue(search ?? "");

  if (sessionId) {
    const [rowsResult, countResult] = await Promise.all([
      supabase.rpc("students_for_session", {
        p_session_id: sessionId,
        p_search: needle,
        p_limit: Math.max(1, limit),
        p_offset: Math.max(0, offset),
      }),
      supabase.rpc("students_for_session_count", {
        p_session_id: sessionId,
        p_search: needle,
      }),
    ]);
    if (rowsResult.error) throw new Error(rowsResult.error.message);
    if (countResult.error) throw new Error(countResult.error.message);
    return {
      rows: (rowsResult.data ?? []) as Student[],
      total: Number(countResult.data ?? 0),
    };
  }

  let query = supabase
    .from(COLLECTIONS.students)
    .select("*", { count: "exact" })
    .like("nim", "1%");
  if (needle) {
    query = query.or(
      `nim.ilike.%${needle}%,name.ilike.%${needle}%,prodi.ilike.%${needle}%,fakultas.ilike.%${needle}%`
    );
  }

  const { data, count, error } = await query
    .order("nim", { ascending: true })
    .range(offset, offset + Math.max(1, limit) - 1);
  if (error) throw new Error(error.message);

  return { rows: (data ?? []) as Student[], total: count ?? 0 };
}

export async function listStudents(search?: string): Promise<Student[]> {
  await ensureSeeded();
  const students = await getAllStudentsCached();

  if (search && search.trim()) {
    const needle = search.trim().toLowerCase();
    return students.filter(
      (student) =>
        student.nim.toLowerCase().includes(needle) ||
        student.name.toLowerCase().includes(needle) ||
        (student.prodi || "").toLowerCase().includes(needle) ||
        (student.fakultas || "").toLowerCase().includes(needle)
    );
  }

  return students;
}

export async function getStudentByNim(nim: string): Promise<Student | null> {
  await ensureSeeded();
  const cleanNim = nim.trim();
  if (!cleanNim) return null;

  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from(COLLECTIONS.students)
    .select("*")
    .eq("nim", cleanNim)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Student) ?? null;
}

export async function getStudentById(id: string): Promise<Student | null> {
  await ensureSeeded();
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from(COLLECTIONS.students)
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Student) ?? null;
}

function isS2Student(student: Pick<Student, "nim" | "jenjang">): boolean {
  return (
    isS2Nim(student.nim) ||
    (typeof student.jenjang === "string" && student.jenjang.trim().toUpperCase() === "S2")
  );
}

export async function createStudent(nim: string, name: string): Promise<Student> {
  await ensureSeeded();
  const cleanNim = nim.trim();
  const cleanName = name.trim();

  if (isS2Nim(cleanNim)) {
    throw new Error(
      `NIM ${cleanNim} adalah mahasiswa jenjang S2 (Magister). Mahasiswa S2 tidak termasuk peserta Pemira KM ITERA.`
    );
  }

  const existing = await getStudentByNim(cleanNim);
  if (existing) {
    throw new Error(`Mahasiswa dengan NIM ${cleanNim} sudah terdaftar.`);
  }

  const derivedProdi = getProdiFromNim(cleanNim);
  const derivedAngkatan = getAngkatanFromNim(cleanNim);
  const student: Student = {
    id: crypto.randomUUID(),
    nim: cleanNim,
    name: cleanName,
    created_at: nowLocalSqlString(),
    prodi: derivedProdi !== UNKNOWN_PRODI ? derivedProdi : null,
    fakultas: getFakultasFromNim(cleanNim),
    jenjang: getJenjangFromNim(cleanNim),
  };

  const supabase = getSupabaseServerClient();
  const { error } = await supabase.from(COLLECTIONS.students).insert(student);
  if (error) {
    if (isUniqueViolation(error)) {
      throw new Error(`Mahasiswa dengan NIM ${cleanNim} sudah terdaftar.`);
    }
    throw new Error(error.message);
  }
  invalidateStudentCache();

  return {
    ...student,
    angkatan: derivedAngkatan !== UNKNOWN_ANGKATAN ? derivedAngkatan : undefined,
  };
}

export async function updateStudent(
  id: string,
  nim: string,
  name: string
): Promise<Student> {
  await ensureSeeded();
  const cleanNim = nim.trim();
  const cleanName = name.trim();

  if (isS2Nim(cleanNim)) {
    throw new Error(
      `NIM ${cleanNim} adalah mahasiswa jenjang S2 (Magister). Mahasiswa S2 tidak termasuk peserta Pemira KM ITERA.`
    );
  }

  const existingWithNim = await getStudentByNim(cleanNim);
  if (existingWithNim && existingWithNim.id !== id) {
    throw new Error(`NIM ${cleanNim} sudah digunakan oleh mahasiswa lain.`);
  }

  const current = await getStudentById(id);
  if (!current) {
    throw new Error("Mahasiswa tidak ditemukan.");
  }

  const nimChanged = current.nim !== cleanNim;
  const derivedProdi = getProdiFromNim(cleanNim);
  const derivedFakultas = getFakultasFromNim(cleanNim);
  const derivedJenjang = getJenjangFromNim(cleanNim);

  const nextProdi =
    nimChanged && derivedProdi !== UNKNOWN_PRODI
      ? derivedProdi
      : current.prodi || (derivedProdi !== UNKNOWN_PRODI ? derivedProdi : null);
  const nextFakultas =
    nimChanged && derivedFakultas
      ? derivedFakultas
      : current.fakultas || derivedFakultas;
  const nextJenjang =
    nimChanged && derivedJenjang
      ? derivedJenjang
      : current.jenjang || derivedJenjang;

  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from(COLLECTIONS.students)
    .update({
      nim: cleanNim,
      name: cleanName,
      prodi: nextProdi,
      fakultas: nextFakultas,
      jenjang: nextJenjang,
    })
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  invalidateStudentCache();

  return data as Student;
}

export async function deleteStudent(id: string): Promise<boolean> {
  await ensureSeeded();
  const student = await getStudentById(id);
  if (!student) return false;

  // FK `attendance.nim -> students.nim` dengan ON DELETE CASCADE membersihkan
  // seluruh presensi mahasiswa ini otomatis.
  await deleteRowById(COLLECTIONS.students, id);
  invalidateStudentCache();
  return true;
}

/** Jumlah DPT jarang berubah; di-cache singkat agar polling monitor tidak menghitung ulang tiap 2,5 detik. */
const DPT_COUNT_TTL_MS = 30_000;
const dptCountCache = new Map<string, { value: number; expiresAt: number }>();

export async function getStudentsCount(sessionId?: string): Promise<number> {
  await ensureSeeded();
  const key = sessionId || "__all__";
  const cached = dptCountCache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.value;

  let value: number;
  if (!sessionId) {
    value = await countRows(COLLECTIONS.students);
  } else {
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase.rpc("eligible_student_count", {
      p_session_id: sessionId,
    });
    if (error) throw new Error(error.message);
    value = Number(data ?? 0);
  }
  dptCountCache.set(key, { value, expiresAt: Date.now() + DPT_COUNT_TTL_MS });
  return value;
}

function invalidateDptCount(): void {
  dptCountCache.clear();
}

export interface ImportStudentRecord {
  nim: string;
  name: string;
  email?: string | null;
  prodi?: string | null;
  fakultas?: string | null;
  jenjang?: string | null;
  status_pemeriksaan?: string | null;
}

export async function importStudents(
  records: ImportStudentRecord[]
): Promise<{
  inserted: number;
  updated: number;
  errors: { row: number; nim?: string; error: string }[];
}> {
  await ensureSeeded();
  let inserted = 0;
  let updated = 0;
  const errors: { row: number; nim?: string; error: string }[] = [];

  // Validasi baris dan dedup NIM dalam satu payload supaya Postgres upsert
  // tidak pernah gagal karena dua baris ber-NIM sama dalam satu batch.
  const validByNim = new Map<string, { row: number; record: ImportStudentRecord }>();
  records.forEach((record, idx) => {
    const rowNum = idx + 1;
    const cleanNim = (record?.nim || "").toString().trim().replace(/\.0+$/, "");
    const cleanName = (record?.name || "").toString().trim();

    if (!cleanNim || !cleanName) {
      errors.push({
        row: rowNum,
        nim: cleanNim,
        error: "NIM dan Nama wajib diisi.",
      });
      return;
    }

    if (
      isS2Nim(cleanNim) ||
      (typeof record?.jenjang === "string" && record.jenjang.trim().toUpperCase() === "S2")
    ) {
      errors.push({
        row: rowNum,
        nim: cleanNim,
        error: "Mahasiswa jenjang S2 (Magister) tidak termasuk peserta Pemira.",
      });
      return;
    }

    validByNim.set(cleanNim, {
      row: rowNum,
      record: {
        ...record,
        nim: cleanNim,
        name: cleanName,
      },
    });
  });

  if (validByNim.size === 0) {
    return { inserted: 0, updated: 0, errors };
  }

  const supabase = getSupabaseServerClient();
  const targetNims = Array.from(validByNim.keys());
  const existingByNim = new Map<string, Student>();

  try {
    await mapLimit(chunk(targetNims, WRITE_CHUNK_SIZE), IMPORT_CONCURRENCY, async (part) => {
      const { data, error } = await supabase
        .from(COLLECTIONS.students)
        .select("*")
        .in("nim", part);
      if (error) throw new Error(error.message);
      for (const st of (data ?? []) as Student[]) {
        existingByNim.set(st.nim, st);
      }
    });

    const operations: Record<string, unknown>[] = [];
    const createdAt = nowLocalSqlString();

    for (const [cleanNim, { record }] of validByNim.entries()) {
      const existing = existingByNim.get(cleanNim);
      const derivedProdi = getProdiFromNim(cleanNim);
      const fallbackProdi = derivedProdi !== UNKNOWN_PRODI ? derivedProdi : null;
      const fallbackFakultas = getFakultasFromNim(cleanNim);
      const fallbackJenjang = getJenjangFromNim(cleanNim);

      const prodi =
        (record.prodi && record.prodi.trim()) || existing?.prodi || fallbackProdi;
      const fakultas =
        (record.fakultas && record.fakultas.trim()) || existing?.fakultas || fallbackFakultas;
      const jenjang =
        (record.jenjang && record.jenjang.trim()) || existing?.jenjang || fallbackJenjang;
      const email =
        (record.email && record.email.trim()) || existing?.email || null;
      const statusPemeriksaan =
        (record.status_pemeriksaan && record.status_pemeriksaan.trim()) ||
        existing?.status_pemeriksaan ||
        null;

      if (existing) {
        updated++;
        operations.push({
          id: existing.id,
          nim: cleanNim,
          name: record.name,
          created_at: existing.created_at,
          email,
          prodi,
          fakultas,
          jenjang,
          status_pemeriksaan: statusPemeriksaan,
        });
      } else {
        inserted++;
        operations.push({
          id: crypto.randomUUID(),
          nim: cleanNim,
          name: record.name,
          created_at: createdAt,
          email,
          prodi,
          fakultas,
          jenjang,
          status_pemeriksaan: statusPemeriksaan,
        });
      }
    }

    for (const batch of chunk(operations, WRITE_CHUNK_SIZE)) {
      const { error } = await supabase
        .from(COLLECTIONS.students)
        .upsert(batch, { onConflict: "nim" });
      if (error) throw new Error(error.message);
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menyimpan data import.";
    errors.push({ row: 0, error: msg });
  }

  invalidateStudentCache();
  return { inserted, updated, errors };
}

// ----------------- SESSIONS -----------------
export async function listSessions(): Promise<Session[]> {
  await ensureSeeded();
  const sessions = await selectAllRows<Session>(COLLECTIONS.sessionsWithCounts, {
    order: { column: "created_at", ascending: false },
    secondary: { column: "id", ascending: false },
  });
  return sortSessionsNewestFirst(sessions.map(withTotalAttendance));
}

export async function getSessionById(
  id: string
): Promise<(Session & { total_attendance: number }) | null> {
  await ensureSeeded();
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from(COLLECTIONS.sessionsWithCounts)
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? withTotalAttendance(data as Session) : null;
}

export async function createSession(data: {
  title: string;
  date: string;
  note?: string;
}): Promise<Session> {
  await ensureSeeded();
  const supabase = getSupabaseServerClient();
  const { data: created, error } = await supabase
    .from(COLLECTIONS.sessions)
    .insert({
      id: crypto.randomUUID(),
      title: data.title.trim(),
      date: data.date.trim(),
      note: data.note?.trim() || null,
      status: "active",
      created_at: nowLocalSqlString(),
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);

  return { ...(created as Session), total_attendance: 0 };
}

export async function updateSessionStatus(
  id: string,
  status: "active" | "closed"
): Promise<Session> {
  await ensureSeeded();
  const current = await getSessionById(id);
  if (!current) {
    throw new Error("Sesi tidak ditemukan.");
  }

  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from(COLLECTIONS.sessions)
    .update({ status })
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as Session;
}

export async function updateSession(
  id: string,
  data: { title?: string; date?: string; note?: string; status?: "active" | "closed" }
): Promise<Session> {
  await ensureSeeded();
  const current = await getSessionById(id);
  if (!current) {
    throw new Error("Sesi tidak ditemukan.");
  }

  const supabase = getSupabaseServerClient();
  const { data: updated, error } = await supabase
    .from(COLLECTIONS.sessions)
    .update({
      title: data.title !== undefined ? data.title.trim() : current.title,
      date: data.date !== undefined ? data.date.trim() : current.date,
      note: data.note !== undefined ? data.note.trim() || null : current.note,
      status: data.status !== undefined ? data.status : current.status,
    })
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return updated as Session;
}

export async function deleteSession(id: string): Promise<boolean> {
  await ensureSeeded();
  const existing = await getSessionById(id);
  if (existing && isLockedSession(existing)) {
    throw new Error(
      "Sesi ini adalah sesi tetap dan tidak dapat dihapus. Tutup sesi bila sudah selesai."
    );
  }

  // FK `attendance.session_id -> sessions.id` dengan ON DELETE CASCADE.
  await deleteRowById(COLLECTIONS.sessions, id);
  return true;
}

// ----------------- STATISTIK (dihitung di Postgres) -----------------

/** Rekap per angkatan langsung dari SQL — tanpa menarik data master ke Node. */
export async function getAngkatanStats(
  sessionId: string
): Promise<{ year: string; total: number; hadir: number }[]> {
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase.rpc("angkatan_stats", {
    p_session_id: sessionId,
  });
  if (error) throw new Error(error.message);

  return ((data ?? []) as { year: string; total: string | number; hadir: string | number }[]).map(
    (row) => ({
      year: row.year,
      total: Number(row.total),
      hadir: Number(row.hadir),
    })
  );
}

/** Mahasiswa belum presensi, diambil langsung dari RPC dengan batas. */
export async function getPendingStudents(
  sessionId: string,
  limit = 4
): Promise<Student[]> {
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase.rpc("pending_students", {
    p_session_id: sessionId,
    p_limit: limit,
  });
  if (error) throw new Error(error.message);
  return (data ?? []) as Student[];
}

// ----------------- ATTENDANCE -----------------
export async function listAttendanceBySession(
  sessionId: string,
  options: { since?: string } = {}
): Promise<Attendance[]> {
  await ensureSeeded();
  const supabase = getSupabaseServerClient();

  // PostgREST membatasi 1000 baris per request (termasuk RPC), jadi
  // dipaginasi. `since` = hanya presensi baru (delta) untuk sinkron ringan.
  const rows: Attendance[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    let query = supabase.rpc("attendance_for_session", { p_session_id: sessionId });
    if (options.since) query = query.gte("scanned_at", options.since);
    const { data, error } = await query
      .order("scanned_at", { ascending: false })
      .order("id", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    const batch = (data ?? []) as Attendance[];
    rows.push(...batch);
    if (batch.length < PAGE_SIZE) break;
  }
  return rows;
}

export async function listRecentAttendance(
  sessionId: string,
  limit = 10
): Promise<Attendance[]> {
  await ensureSeeded();
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase.rpc("recent_attendance_for_session", {
    p_session_id: sessionId,
    p_limit: limit,
  });
  if (error) throw new Error(error.message);
  return (data ?? []) as Attendance[];
}

export async function recordAttendance(
  sessionId: string,
  rawNim: string,
  allowAutoRegisterName?: string
): Promise<AttendanceResult> {
  await ensureSeeded();
  const cleanNim = rawNim.trim();
  if (!cleanNim) {
    return {
      status: "error",
      message: "NIM tidak boleh kosong.",
    };
  }

  const supabase = getSupabaseServerClient();

  // Sesi & mahasiswa diambil paralel (dulu 6 query berurutan).
  const [sessionRes, studentRes] = await Promise.all([
    supabase
      .from(COLLECTIONS.sessions)
      .select("id, status, locked")
      .eq("id", sessionId)
      .maybeSingle(),
    supabase
      .from(COLLECTIONS.students)
      .select(STUDENT_LOOKUP_COLUMNS)
      .eq("nim", cleanNim)
      .maybeSingle(),
  ]);
  if (sessionRes.error) throw new Error(sessionRes.error.message);
  if (studentRes.error) throw new Error(studentRes.error.message);
  const session = sessionRes.data as Pick<Session, "id" | "status" | "locked"> | null;

  if (!session) {
    return {
      status: "error",
      message: "Sesi presensi tidak ditemukan.",
    };
  }

  if (session.status === "closed") {
    return {
      status: "session_closed",
      message: "Sesi presensi ini sudah ditutup. Tidak dapat menerima presensi baru.",
    };
  }

  const scopeLocked = isLockedSession(session);
  const scope = scopeLocked ? sessionScopeOf(session.id) : "all";
  let student = (studentRes.data as Student | null) ?? null;

  if (isS2Nim(cleanNim) || (student && isS2Student(student))) {
    return {
      status: "not_eligible",
      message: `NIM ${cleanNim}${student ? ` (${student.name})` : ""} adalah mahasiswa jenjang S2 (Magister) dan tidak berhak mengikuti presensi Pemira KM ITERA.`,
      student: student ? { nim: student.nim, name: student.name } : undefined,
    };
  }

  if (!student && allowAutoRegisterName && allowAutoRegisterName.trim()) {
    const cleanName = allowAutoRegisterName.trim();
    const candidate: Student = {
      id: "",
      nim: cleanNim,
      name: cleanName,
      created_at: "",
      fakultas: getFakultasFromNim(cleanNim),
      prodi: getProdiFromNim(cleanNim),
    };
    if (!isEligibleForScope(scope, candidate)) {
      const scopeLabel = SCOPE_LABELS[scope as keyof typeof SCOPE_LABELS] || scope;
      return {
        status: "not_eligible",
        message: `NIM ${cleanNim} (${cleanName} — ${getStudentScopeLabel(candidate)}) tidak termasuk peserta ${scopeLabel} pada sesi ini.`,
        student: { nim: cleanNim, name: cleanName },
      };
    }
    try {
      student = await createStudent(cleanNim, cleanName);
    } catch {
      student = await getStudentByNim(cleanNim);
    }
  }

  if (!student) {
    return {
      status: "not_found",
      message: `NIM ${cleanNim} tidak terdaftar di data master mahasiswa.`,
    };
  }

  if (!isEligibleForScope(scope, student)) {
    const scopeLabel = SCOPE_LABELS[scope as keyof typeof SCOPE_LABELS] || scope;
    return {
      status: "not_eligible",
      message: `NIM ${cleanNim} (${student.name} — ${getStudentScopeLabel(student)}) tidak termasuk peserta ${scopeLabel} pada sesi ini.`,
      student: { nim: student.nim, name: student.name },
    };
  }

  const derivedProdi = getProdiFromNim(student.nim);
  const derivedAngkatan = getAngkatanFromNim(student.nim);
  const studentMeta = {
    prodi: student.prodi ?? (derivedProdi !== UNKNOWN_PRODI ? derivedProdi : null),
    angkatan: student.angkatan ?? (derivedAngkatan !== UNKNOWN_ANGKATAN ? derivedAngkatan : null),
    fakultas: student.fakultas ?? getFakultasFromNim(student.nim),
  };

  // Tidak perlu cek "sudah hadir" terpisah: constraint unique (session_id, nim)
  // menolak duplikat dan ditangani di cabang isUniqueViolation di bawah.
  const { data: created, error } = await supabase
    .from(COLLECTIONS.attendance)
    .insert({
      session_id: sessionId,
      nim: student.nim,
      name: student.name,
      scanned_at: getNowWibString(),
      prodi: student.prodi ?? null,
      angkatan: student.angkatan ?? null,
    })
    .select("*")
    .maybeSingle();

  if (error) {
    // Constraint `unique (session_id, nim)` mengantisipasi dua scan bersamaan.
    if (isUniqueViolation(error)) {
      const { data: raced } = await supabase
        .from(COLLECTIONS.attendance)
        .select("*")
        .eq("session_id", sessionId)
        .eq("nim", cleanNim)
        .maybeSingle();
      const base = raced as Attendance | null;
      const attendance = base
        ? {
            ...base,
            prodi: base.prodi || studentMeta.prodi,
            angkatan: base.angkatan || studentMeta.angkatan,
            fakultas: base.fakultas || studentMeta.fakultas,
          }
        : undefined;
      const timeHHmm = formatWibTimeHHmm(attendance?.scanned_at);
      return {
        status: "already_attended",
        message: `Mahasiswa sudah tercatat hadir pada pukul ${timeHHmm} WIB`,
        student: { nim: student.nim, name: student.name },
        attendance,
      };
    }
    throw new Error(error.message);
  }

  const base = created as Attendance;
  const attendance = {
    ...base,
    prodi: base.prodi || studentMeta.prodi,
    angkatan: base.angkatan || studentMeta.angkatan,
    fakultas: base.fakultas || studentMeta.fakultas,
  };
  return {
    status: "success",
    message: `Berhasil mencatat presensi: ${student.name} (${student.nim})`,
    student: {
      nim: student.nim,
      name: student.name,
    },
    attendance,
  };
}

export interface ImportAttendanceResult {
  inserted: number;
  alreadyAttended: number;
  notFound: string[];
  notEligible: string[];
  invalid: number;
}

/** Kolom mahasiswa yang cukup untuk mencatat presensi. */
const STUDENT_LOOKUP_COLUMNS = "id, nim, name, created_at, prodi, angkatan, fakultas";

/** Sama dengan SQL `session_scope()` di migrasi 0003. */
function sessionScopeOf(sessionId: string): string {
  switch (sessionId) {
    case "session-fixed-tpb":
      return "tpb";
    case "session-fixed-fs":
      return "fs";
    case "session-fixed-fti":
      return "fti";
    case "session-fixed-ftik":
      return "ftik";
    default:
      return "all";
  }
}

/** Jalankan `fn` untuk tiap item dengan paralelisme terbatas. */
async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i]);
    }
  });
  await Promise.all(workers);
  return results;
}

/** Aturan sama dengan SQL `eligible_students()` di migrasi 0003. */
function isEligibleForScope(scope: string, student: Student): boolean {
  if (isS2Student(student)) {
    return false;
  }
  const isTpb = student.nim.startsWith("126");
  const fakultas = student.fakultas || getFakultasFromNim(student.nim);
  switch (scope) {
    case "tpb":
      return isTpb;
    case "fs":
      return !isTpb && fakultas === "FAKULTAS SAINS";
    case "fti":
      return !isTpb && fakultas === "FAKULTAS TEKNOLOGI INDUSTRI";
    case "ftik":
      return !isTpb && fakultas === "FAKULTAS TEKNOLOGI INFRASTRUKTUR DAN KEWILAYAHAN";
    default:
      return true;
  }
}

/**
 * Catat kehadiran massal (mis. dari file Excel) untuk satu sesi.
 * NIM yang tidak ada di data master / tidak sesuai cakupan sesi dilewati,
 * NIM yang sudah hadir tidak ditimpa.
 */
export async function importAttendance(
  sessionId: string,
  rawNims: string[]
): Promise<ImportAttendanceResult> {
  await ensureSeeded();
  const supabase = getSupabaseServerClient();

  const { data: sessionRow, error: sessionError } = await supabase
    .from(COLLECTIONS.sessions)
    .select("id, status, locked")
    .eq("id", sessionId)
    .maybeSingle();
  if (sessionError) throw new Error(sessionError.message);
  const session = sessionRow as Pick<Session, "id" | "status" | "locked"> | null;
  if (!session) throw new Error("Sesi presensi tidak ditemukan.");
  if (session.status === "closed") {
    throw new Error("Sesi presensi ini sudah ditutup. Buka kembali sesi untuk mengimpor kehadiran.");
  }

  let invalid = 0;
  const nims: string[] = [];
  const seen = new Set<string>();
  for (const raw of rawNims) {
    const nim = String(raw ?? "").trim().replace(/\.0+$/, "");
    if (!/^\d{6,15}$/.test(nim)) {
      invalid++;
      continue;
    }
    if (seen.has(nim)) continue;
    seen.add(nim);
    nims.push(nim);
  }

  const scope = isLockedSession(session) ? sessionScopeOf(session.id) : "all";

  // Ambil data mahasiswa per 500 NIM (batas panjang URL), beberapa sekaligus.
  const studentsByNim = new Map<string, Student>();
  await mapLimit(chunk(nims, WRITE_CHUNK_SIZE), IMPORT_CONCURRENCY, async (part) => {
    const { data, error } = await supabase
      .from(COLLECTIONS.students)
      .select(STUDENT_LOOKUP_COLUMNS)
      .in("nim", part);
    if (error) throw new Error(error.message);
    for (const st of (data ?? []) as unknown as Student[]) studentsByNim.set(st.nim, st);
  });

  const notFound: string[] = [];
  const notEligible: string[] = [];
  const scannedAt = nowLocalSqlString();
  const rows: Record<string, unknown>[] = [];

  for (const nim of nims) {
    if (isS2Nim(nim)) {
      notEligible.push(nim);
      continue;
    }
    const student = studentsByNim.get(nim);
    if (!student) {
      notFound.push(nim);
      continue;
    }
    if (!isEligibleForScope(scope, student)) {
      notEligible.push(nim);
      continue;
    }
    rows.push({
      session_id: sessionId,
      nim: student.nim,
      name: student.name,
      scanned_at: scannedAt,
      prodi: student.prodi ?? null,
      angkatan: student.angkatan ?? null,
    });
  }

  // Tulis langsung; yang sudah hadir dilewati oleh ON CONFLICT DO NOTHING,
  // jadi tidak perlu query "cek sudah hadir" terpisah.
  const insertedCounts = await mapLimit(
    chunk(rows, IMPORT_INSERT_CHUNK),
    IMPORT_CONCURRENCY,
    async (part) => {
      const { data, error } = await supabase
        .from(COLLECTIONS.attendance)
        .upsert(part, { onConflict: "session_id,nim", ignoreDuplicates: true })
        .select("nim");
      if (error) throw new Error(error.message);
      return data?.length ?? 0;
    }
  );
  const inserted = insertedCounts.reduce((sum, n) => sum + n, 0);

  return {
    inserted,
    alreadyAttended: rows.length - inserted,
    notFound,
    notEligible,
    invalid,
  };
}

export async function deleteAttendance(sessionId: string, nim: string): Promise<boolean> {
  await ensureSeeded();
  const session = await getSessionById(sessionId);
  if (!session) {
    const err = new Error("Sesi presensi tidak ditemukan.") as Error & { statusCode?: number };
    err.statusCode = 404;
    throw err;
  }
  if (session.status === "closed") {
    const err = new Error("Sesi presensi sudah ditutup.") as Error & { statusCode?: number };
    err.statusCode = 403;
    throw err;
  }

  const supabase = getSupabaseServerClient();
  const { error } = await supabase
    .from(COLLECTIONS.attendance)
    .delete()
    .eq("session_id", sessionId)
    .eq("nim", nim);
  if (error) throw new Error(error.message);
  return true;
}

// Parsing NIM dipakai bersama oleh client dan server. Didefinisikan sekali di
// `nim-utils.ts` lalu di-re-export di sini agar tidak ada dua implementasi
// yang bisa berbeda hasilnya.
export {
  getProdiFromNim,
  getAngkatanFromNim,
  getFakultasFromNim,
  getJenjangFromNim,
  isS2Nim,
} from "./nim-utils";
