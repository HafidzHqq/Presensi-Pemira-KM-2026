import crypto from "node:crypto";
import {
  collection,
  doc,
  getCountFromServer,
  getDocs,
  query,
  setDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import {
  getDb,
  ensureSeeded,
  COLLECTIONS,
  attendanceDocId,
  nowLocalSqlString,
  getDocData,
  removeDoc,
  isLockedSession,
  type Student,
  type Session,
  type Attendance,
  type Admin,
} from "./db";

export interface AttendanceResult {
  status: "success" | "already_attended" | "not_found" | "session_closed" | "error";
  message: string;
  student?: {
    nim: string;
    name: string;
  };
  attendance?: Attendance;
}

// ----------------- HELPERS -----------------

/** Batas aman operasi per write batch Firestore (maksimum resmi 500). */
const BATCH_LIMIT = 400;

/** Cache singkat daftar mahasiswa untuk endpoint agregat (monitor/stats). */
const STUDENT_LIST_TTL_MS = 15_000;

let studentCache: { data: Student[]; expiresAt: number } | null = null;

async function getAllDocuments<T>(collectionName: string): Promise<T[]> {
  const snapshot = await getDocs(collection(getDb(), collectionName));
  return snapshot.docs.map((entry) => entry.data() as T);
}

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

async function countAttendanceForSession(sessionId: string): Promise<number> {
  const snapshot = await getCountFromServer(
    query(
      collection(getDb(), COLLECTIONS.attendance),
      where("session_id", "==", sessionId)
    )
  );
  return snapshot.data().count;
}

async function withTotalAttendance<T extends Session>(
  session: T
): Promise<T & { total_attendance: number }> {
  const total = await countAttendanceForSession(session.id);
  return { ...session, total_attendance: total };
}

async function getAllStudentsCached(): Promise<Student[]> {
  const now = Date.now();
  if (studentCache && studentCache.expiresAt > now) {
    return studentCache.data;
  }
  const students = sortByNim(await getAllDocuments<Student>(COLLECTIONS.students));
  studentCache = { data: students, expiresAt: now + STUDENT_LIST_TTL_MS };
  return students;
}

function invalidateStudentCache(): void {
  studentCache = null;
}

/** Daftar seluruh mahasiswa tanpa cache (untuk halaman data master). */
export async function listAllStudents(): Promise<Student[]> {
  await ensureSeeded();
  return sortByNim(await getAllDocuments<Student>(COLLECTIONS.students));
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
  const admins = await getAllDocuments<Admin>(COLLECTIONS.admins);
  return admins.find((admin) => admin.email.toLowerCase() === target) || null;
}

export async function findAdminById(id: string): Promise<Admin | null> {
  await ensureSeeded();
  return getDocData<Admin>(COLLECTIONS.admins, id);
}

// ----------------- STUDENTS -----------------
export async function listStudents(search?: string): Promise<Student[]> {
  await ensureSeeded();
  const students = await getAllStudentsCached();

  if (search && search.trim()) {
    const needle = search.trim().toLowerCase();
    return students.filter(
      (student) =>
        student.nim.toLowerCase().includes(needle) ||
        student.name.toLowerCase().includes(needle)
    );
  }

  return students;
}

export async function getStudentByNim(nim: string): Promise<Student | null> {
  await ensureSeeded();
  const cleanNim = nim.trim();
  if (!cleanNim) return null;

  // Query langsung pada field nim (1 dokumen dibaca), bukan seluruh koleksi.
  const snapshot = await getDocs(
    query(collection(getDb(), COLLECTIONS.students), where("nim", "==", cleanNim))
  );
  if (snapshot.empty) return null;
  return snapshot.docs[0].data() as Student;
}

export async function getStudentById(id: string): Promise<Student | null> {
  await ensureSeeded();
  return getDocData<Student>(COLLECTIONS.students, id);
}

export async function createStudent(nim: string, name: string): Promise<Student> {
  await ensureSeeded();
  const cleanNim = nim.trim();
  const cleanName = name.trim();

  const existing = await getStudentByNim(cleanNim);
  if (existing) {
    throw new Error(`Mahasiswa dengan NIM ${cleanNim} sudah terdaftar.`);
  }

  const id = crypto.randomUUID();
  const createdAt = nowLocalSqlString();
  const student: Student = {
    id,
    nim: cleanNim,
    name: cleanName,
    created_at: createdAt,
  };

  await setDoc(
    doc(getDb(), COLLECTIONS.students, id),
    student as unknown as Record<string, unknown>
  );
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

  const updated: Student = {
    ...current,
    nim: cleanNim,
    name: cleanName,
  };

  // ID dokumen presensi bersifat deterministik (`sessionId_nim`), jadi saat NIM
  // berubah dokumen lama harus dipindahkan agar riwayat presensi tetap menempel.
  if (current.nim !== cleanNim) {
    await migrateAttendanceNim(current.nim, cleanNim);
  }

  await setDoc(
    doc(getDb(), COLLECTIONS.students, id),
    updated as unknown as Record<string, unknown>
  );
  invalidateStudentCache();

  return updated;
}

/**
 * Pindahkan seluruh dokumen presensi dari satu NIM ke NIM baru.
 * Dipakai saat admin mengubah NIM mahasiswa agar riwayat presensinya tidak hilang
 * dan tidak tertinggal dengan ID dokumen lama.
 */
async function migrateAttendanceNim(oldNim: string, newNim: string): Promise<void> {
  const snapshot = await getDocs(
    query(collection(getDb(), COLLECTIONS.attendance), where("nim", "==", oldNim))
  );
  if (snapshot.empty) return;

  const rows = snapshot.docs.map((entry) => entry.data() as Attendance);
  const oldRefs = snapshot.docs.map((entry) => entry.ref);

  for (let i = 0; i < rows.length; i += BATCH_LIMIT) {
    const chunk = rows.slice(i, i + BATCH_LIMIT);
    const batch = writeBatch(getDb());
    chunk.forEach((row) => {
      const newId = attendanceDocId(row.session_id, newNim);
      batch.set(doc(getDb(), COLLECTIONS.attendance, newId), {
        ...row,
        id: newId,
        nim: newNim,
      });
    });
    await batch.commit();
  }

  for (let i = 0; i < oldRefs.length; i += BATCH_LIMIT) {
    const batch = writeBatch(getDb());
    oldRefs.slice(i, i + BATCH_LIMIT).forEach((ref) => batch.delete(ref));
    await batch.commit();
  }
}

export async function deleteStudent(id: string): Promise<boolean> {
  await ensureSeeded();

  // Ambil NIM lebih dulu supaya presensi milik mahasiswa ini bisa ikut dibersihkan.
  const student = await getDocData<Student>(COLLECTIONS.students, id);
  if (!student) return false;

  // Cascade manual: hapus seluruh presensi mahasiswa ini di semua sesi,
  // supaya tidak tersisa dokumen presensi "yatim" yang tetap terhitung di
  // statistik kehadiran.
  const attendanceSnapshot = await getDocs(
    query(
      collection(getDb(), COLLECTIONS.attendance),
      where("nim", "==", student.nim)
    )
  );
  const attendanceRefs = attendanceSnapshot.docs.map((entry) => entry.ref);

  for (let i = 0; i < attendanceRefs.length; i += BATCH_LIMIT) {
    const batch = writeBatch(getDb());
    attendanceRefs.slice(i, i + BATCH_LIMIT).forEach((ref) => batch.delete(ref));
    await batch.commit();
  }

  await removeDoc(COLLECTIONS.students, id);
  invalidateStudentCache();
  return true;
}

export async function getStudentsCount(): Promise<number> {
  await ensureSeeded();
  const snapshot = await getCountFromServer(collection(getDb(), COLLECTIONS.students));
  return snapshot.data().count;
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

  const existingStudents = await getAllDocuments<Student>(COLLECTIONS.students);
  const idByNim = new Map(existingStudents.map((student) => [student.nim, student.id]));
  const operations: { id: string; data: Record<string, unknown> }[] = [];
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

    const existingId = idByNim.get(cleanNim);
    if (existingId) {
      operations.push({ id: existingId, data: { name: cleanName } });
      updated++;
      return;
    }

    const id = crypto.randomUUID();
    idByNim.set(cleanNim, id);
    operations.push({
      id,
      data: { id, nim: cleanNim, name: cleanName, created_at: createdAt },
    });
    inserted++;
  });

  try {
    for (let i = 0; i < operations.length; i += BATCH_LIMIT) {
      const batch = writeBatch(getDb());
      for (const operation of operations.slice(i, i + BATCH_LIMIT)) {
        batch.set(doc(getDb(), COLLECTIONS.students, operation.id), operation.data, {
          merge: true,
        });
      }
      await batch.commit();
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
  const sessions = sortSessionsNewestFirst(
    await getAllDocuments<Session>(COLLECTIONS.sessions)
  );
  return Promise.all(sessions.map((session) => withTotalAttendance(session)));
}

export async function getSessionById(
  id: string
): Promise<(Session & { total_attendance: number }) | null> {
  await ensureSeeded();
  const session = await getDocData<Session>(COLLECTIONS.sessions, id);
  if (!session) return null;
  return withTotalAttendance(session);
}

export async function createSession(data: {
  title: string;
  date: string;
  note?: string;
}): Promise<Session> {
  await ensureSeeded();
  const id = crypto.randomUUID();
  const session = {
    id,
    title: data.title.trim(),
    date: data.date.trim(),
    note: data.note?.trim() || null,
    status: "active" as const,
    created_at: nowLocalSqlString(),
  };

  await setDoc(
    doc(getDb(), COLLECTIONS.sessions, id),
    session as unknown as Record<string, unknown>
  );

  return { ...session, total_attendance: 0 };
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

  const { total_attendance: _ignored, ...session } = current;
  const updated = { ...session, status };
  await setDoc(
    doc(getDb(), COLLECTIONS.sessions, id),
    updated as unknown as Record<string, unknown>
  );

  return updated;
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

  const updated = {
    id,
    title: data.title !== undefined ? data.title.trim() : current.title,
    date: data.date !== undefined ? data.date.trim() : current.date,
    note: data.note !== undefined ? data.note.trim() || null : current.note,
    status: data.status !== undefined ? data.status : current.status,
    created_at: current.created_at,
    locked: current.locked ?? false,
    sort_order: current.sort_order,
  };

  await setDoc(
    doc(getDb(), COLLECTIONS.sessions, id),
    updated as unknown as Record<string, unknown>
  );

  return updated;
}

export async function deleteSession(id: string): Promise<boolean> {
  await ensureSeeded();

  const existing = await getDocData<Session>(COLLECTIONS.sessions, id);
  if (existing && isLockedSession(existing)) {
    throw new Error(
      "Sesi ini adalah sesi tetap dan tidak dapat dihapus. Tutup sesi bila sudah selesai."
    );
  }

  // Cascade manual: hapus seluruh presensi milik sesi ini (setara ON DELETE CASCADE).
  const attendanceSnapshot = await getDocs(
    query(
      collection(getDb(), COLLECTIONS.attendance),
      where("session_id", "==", id)
    )
  );
  const attendanceRefs = attendanceSnapshot.docs.map((entry) => entry.ref);

  for (let i = 0; i < attendanceRefs.length; i += BATCH_LIMIT) {
    const batch = writeBatch(getDb());
    attendanceRefs.slice(i, i + BATCH_LIMIT).forEach((ref) => batch.delete(ref));
    await batch.commit();
  }

  await removeDoc(COLLECTIONS.sessions, id);
  return true;
}

// ----------------- ATTENDANCE -----------------
export async function listAttendanceBySession(
  sessionId: string
): Promise<Attendance[]> {
  await ensureSeeded();
  const snapshot = await getDocs(
    query(
      collection(getDb(), COLLECTIONS.attendance),
      where("session_id", "==", sessionId)
    )
  );
  return sortAttendanceNewestFirst(
    snapshot.docs.map((entry) => entry.data() as Attendance)
  );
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
      message: "Sesi presensi ini sudah ditutup. Tidak dapat menerima presensi baru.",
    };
  }

  const cleanNim = rawNim.trim();
  if (!cleanNim) {
    return {
      status: "error",
      message: "NIM tidak boleh kosong.",
    };
  }

  // 1. Lookup student
  let student = await getStudentByNim(cleanNim);

  // Bila belum terdaftar tetapi admin mengirimkan nama, daftarkan cepat.
  if (!student && allowAutoRegisterName && allowAutoRegisterName.trim()) {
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

  // 2. Cek presensi ganda lewat ID dokumen deterministik (session_id + nim).
  const attendanceId = attendanceDocId(sessionId, cleanNim);
  const existingAtt = await getDocData<Attendance>(COLLECTIONS.attendance, attendanceId);

  if (existingAtt) {
    return {
      status: "already_attended",
      message: `Mahasiswa ${existingAtt.name} (${existingAtt.nim}) sudah presensi sebelumnya.`,
      student: {
        nim: student.nim,
        name: student.name,
      },
      attendance: existingAtt,
    };
  }

  // 3. Simpan presensi baru
  const created: Attendance = {
    id: attendanceId,
    session_id: sessionId,
    nim: student.nim,
    name: student.name,
    scanned_at: nowLocalSqlString(),
  };

  await setDoc(
    doc(getDb(), COLLECTIONS.attendance, attendanceId),
    created as unknown as Record<string, unknown>
  );

  return {
    status: "success",
    message: `Berhasil mencatat presensi: ${student.name} (${student.nim})`,
    student: {
      nim: student.nim,
      name: student.name,
    },
    attendance: created,
  };
}

export async function deleteAttendance(sessionId: string, nim: string): Promise<boolean> {
  await ensureSeeded();
  await removeDoc(COLLECTIONS.attendance, attendanceDocId(sessionId, nim));
  return true;
}

// Parsing NIM dipakai bersama oleh client dan server. Didefinisikan sekali di
// `nim-utils.ts` lalu di-re-export di sini agar tidak ada dua implementasi
// yang bisa berbeda hasilnya (dulu client menampilkan "-" untuk NIM 22xxxxxx
// sementara server menghitungnya "2022").
export { getProdiFromNim, getAngkatanFromNim } from "./nim-utils";
