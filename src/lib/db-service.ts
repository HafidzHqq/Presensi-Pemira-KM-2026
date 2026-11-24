import crypto from "node:crypto";
import {
  ensureSeeded,
  deleteRowById,
  isLockedSession,
  nowLocalSqlString,
  selectAllRows,
  COLLECTIONS,
  type Admin,
  type Attendance,
  type Session,
  type Student,
} from "./db";
import { getSupabaseServerClient } from "./supabase";
import { getNowWibString, formatWibTimeHHmm } from "./date-utils";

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
  return student.fakultas || "Fakultas lain";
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

  let query = supabase.from(COLLECTIONS.students).select("*", { count: "exact" });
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

export async function createStudent(nim: string, name: string): Promise<Student> {
  await ensureSeeded();
  const cleanNim = nim.trim();
  const cleanName = name.trim();

  const existing = await getStudentByNim(cleanNim);
  if (existing) {
    throw new Error(`Mahasiswa dengan NIM ${cleanNim} sudah terdaftar.`);
  }

  const student: Student = {
    id: crypto.randomUUID(),
    nim: cleanNim,
    name: cleanName,
    created_at: nowLocalSqlString(),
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

  return student;
}

export async function updateStudent(
  id: string,
  nim: string,
  name: string
): Promise<Student> {
  await ensureSeeded();
  const cleanNim = nim.trim();
  const cleanName = name.trim();

  const existingWithNim = await getStudentByNim(cleanNim);
  if (existingWithNim && existingWithNim.id !== id) {
    throw new Error(`NIM ${cleanNim} sudah digunakan oleh mahasiswa lain.`);
  }

  const current = await getStudentById(id);
  if (!current) {
    throw new Error("Mahasiswa tidak ditemukan.");
  }

  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from(COLLECTIONS.students)
    .update({ nim: cleanNim, name: cleanName })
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

export async function getStudentsCount(sessionId?: string): Promise<number> {
  await ensureSeeded();
  if (!sessionId) return countRows(COLLECTIONS.students);

  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase.rpc("eligible_student_count", {
    p_session_id: sessionId,
  });
  if (error) throw new Error(error.message);
  return Number(data ?? 0);
}

export async function importStudents(
  records: { nim: string; name: string }[]
): Promise<{
  inserted: number;
  updated: number;
  errors: { row: number; nim?: string; error: string }[];
}> {
  await ensureSeeded();
  let inserted = 0;
  let updated = 0;
  const errors: { row: number; nim?: string; error: string }[] = [];

  const existingStudents = await getAllStudents();
  const existingByNim = new Map(existingStudents.map((student) => [student.nim, student]));
  const operations: Record<string, unknown>[] = [];
  const createdAt = nowLocalSqlString();

  records.forEach((record, idx) => {
    const rowNum = idx + 1;
    const cleanNim = (record.nim || "").toString().trim();
    const cleanName = (record.name || "").toString().trim();

    if (!cleanNim || !cleanName) {
      errors.push({
        row: rowNum,
        nim: cleanNim,
        error: "NIM dan Nama wajib diisi.",
      });
      return;
    }

    const existing = existingByNim.get(cleanNim);
    if (existing) {
      updated++;
      operations.push({
        id: existing.id,
        nim: cleanNim,
        name: cleanName,
        created_at: existing.created_at,
      });
      return;
    }

    const id = crypto.randomUUID();
    existingByNim.set(cleanNim, {
      id,
      nim: cleanNim,
      name: cleanName,
      created_at: createdAt,
    });
    operations.push({ id, nim: cleanNim, name: cleanName, created_at: createdAt });
    inserted++;
  });

  try {
    const supabase = getSupabaseServerClient();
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
  sessionId: string
): Promise<Attendance[]> {
  await ensureSeeded();
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase.rpc("attendance_for_session", {
    p_session_id: sessionId,
  });
  if (error) throw new Error(error.message);
  return sortAttendanceNewestFirst((data ?? []) as Attendance[]);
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
  const session = await getSessionById(sessionId);

  if (!session) {
    return {
      status: "error",
      message: "Sesi presensi tidak ditemukan.",
    };
  }

  if (session.status === "closed") {
    return {
      status: "session_closed",
      message: "Sesi presensi sudah ditutup.",
    };
  }

  const cleanNim = rawNim.trim();
  if (!cleanNim) {
    return {
      status: "error",
      message: "NIM tidak boleh kosong.",
    };
  }

  const supabase = getSupabaseServerClient();
  const scopeLocked = isLockedSession(session);

  let student = await getStudentByNim(cleanNim);

  if (!student && !scopeLocked && allowAutoRegisterName && allowAutoRegisterName.trim()) {
    try {
      student = await createStudent(cleanNim, allowAutoRegisterName.trim());
    } catch {
      // ignore
    }
  }

  if (!student) {
    return {
      status: "not_found",
      message: `NIM ${cleanNim} tidak terdaftar di data master mahasiswa.`,
    };
  }

  if (scopeLocked) {
    let scope: string | undefined = FIXED_SESSION_SCOPE_MAP[sessionId];
    if (!scope) {
      const { data: rpcScope, error: scopeError } = await supabase.rpc("session_scope", {
        p_session_id: sessionId,
      });
      if (scopeError) throw new Error(scopeError.message);
      scope = (rpcScope as string) || "all";
    }

    if (scope && scope !== "all" && !isEligibleForScope(scope, student)) {
      const scopeLabel = SCOPE_LABELS[scope as keyof typeof SCOPE_LABELS] || scope;
      const studentScope = getStudentScopeLabel(student);
      return {
        status: "not_eligible",
        message: `Mahasiswa ini termasuk lingkup ${studentScope}, bukan sesi ${scopeLabel}.`,
        student: {
          nim: student.nim,
          name: student.name,
        },
      };
    }
  }

  const studentMeta = {
    prodi: student.prodi ?? null,
    angkatan: student.angkatan ?? null,
    fakultas: student.fakultas ?? null,
  };

  const { data: existingAtt, error: readError } = await supabase
    .from(COLLECTIONS.attendance)
    .select("*")
    .eq("session_id", sessionId)
    .eq("nim", cleanNim)
    .maybeSingle();
  if (readError) throw new Error(readError.message);

  if (existingAtt) {
    const base = existingAtt as Attendance;
    const attendance = {
      ...base,
      prodi: base.prodi || studentMeta.prodi,
      angkatan: base.angkatan || studentMeta.angkatan,
      fakultas: base.fakultas || studentMeta.fakultas,
    };
    const timeHHmm = formatWibTimeHHmm(attendance.scanned_at);
    return {
      status: "already_attended",
      message: `Mahasiswa sudah tercatat hadir pada pukul ${timeHHmm} WIB`,
      student: {
        nim: student.nim,
        name: student.name,
      },
      attendance,
    };
  }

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

/** Aturan sama dengan SQL `eligible_students()` di migrasi 0003. */
function isEligibleForScope(scope: string, student: Student): boolean {
  const isTpb = student.nim.startsWith("126");
  switch (scope) {
    case "tpb":
      return isTpb;
    case "fs":
      return !isTpb && student.fakultas === "FAKULTAS SAINS";
    case "fti":
      return !isTpb && student.fakultas === "FAKULTAS TEKNOLOGI INDUSTRI";
    case "ftik":
      return !isTpb && student.fakultas === "FAKULTAS TEKNOLOGI INFRASTRUKTUR DAN KEWILAYAHAN";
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
  const session = await getSessionById(sessionId);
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

  const supabase = getSupabaseServerClient();

  let scope = "all";
  if (isLockedSession(session)) {
    const { data, error } = await supabase.rpc("session_scope", { p_session_id: sessionId });
    if (error) throw new Error(error.message);
    scope = (data as string) || "all";
  }

  const studentsByNim = new Map<string, Student>();
  const attendedNims = new Set<string>();
  for (const part of chunk(nims, WRITE_CHUNK_SIZE)) {
    const [studentsRes, attendanceRes] = await Promise.all([
      supabase.from(COLLECTIONS.students).select("*").in("nim", part),
      supabase
        .from(COLLECTIONS.attendance)
        .select("nim")
        .eq("session_id", sessionId)
        .in("nim", part),
    ]);
    if (studentsRes.error) throw new Error(studentsRes.error.message);
    if (attendanceRes.error) throw new Error(attendanceRes.error.message);
    for (const st of (studentsRes.data ?? []) as Student[]) studentsByNim.set(st.nim, st);
    for (const row of (attendanceRes.data ?? []) as { nim: string }[]) attendedNims.add(row.nim);
  }

  const notFound: string[] = [];
  const notEligible: string[] = [];
  let alreadyAttended = 0;
  const scannedAt = nowLocalSqlString();
  const rows: Record<string, unknown>[] = [];

  for (const nim of nims) {
    const student = studentsByNim.get(nim);
    if (!student) {
      notFound.push(nim);
      continue;
    }
    if (!isEligibleForScope(scope, student)) {
      notEligible.push(nim);
      continue;
    }
    if (attendedNims.has(nim)) {
      alreadyAttended++;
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

  let inserted = 0;
  for (const part of chunk(rows, WRITE_CHUNK_SIZE)) {
    const { data, error } = await supabase
      .from(COLLECTIONS.attendance)
      .upsert(part, { onConflict: "session_id,nim", ignoreDuplicates: true })
      .select("nim");
    if (error) throw new Error(error.message);
    const count = data?.length ?? 0;
    inserted += count;
    alreadyAttended += part.length - count;
  }

  return { inserted, alreadyAttended, notFound, notEligible, invalid };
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
export { getProdiFromNim, getAngkatanFromNim } from "./nim-utils";
