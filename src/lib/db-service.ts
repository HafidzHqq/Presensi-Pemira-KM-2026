import { query, Student, Session, Attendance, Admin } from "./db";
import crypto from "node:crypto";

export interface AttendanceResult {
  status: "success" | "already_attended" | "not_found" | "session_closed" | "error";
  message: string;
  student?: {
    nim: string;
    name: string;
  };
  attendance?: Attendance;
}

// ----------------- ADMIN / AUTH -----------------
export async function findAdminByEmail(email: string): Promise<Admin | null> {
  const rows = await query<Admin>("SELECT * FROM admins WHERE lower(email) = lower($1)", [email.trim()]);
  return rows[0] || null;
}

export async function findAdminById(id: string): Promise<Admin | null> {
  const rows = await query<Admin>("SELECT * FROM admins WHERE id = $1", [id]);
  return rows[0] || null;
}

// ----------------- STUDENTS -----------------
export async function listStudents(search?: string): Promise<Student[]> {
  if (search && search.trim()) {
    const q = `%${search.trim()}%`;
    return await query<Student>(
      "SELECT * FROM students WHERE nim ILIKE $1 OR name ILIKE $2 ORDER BY nim ASC",
      [q, q]
    );
  }
  return await query<Student>("SELECT * FROM students ORDER BY nim ASC");
}

export async function getStudentByNim(nim: string): Promise<Student | null> {
  const cleanNim = nim.trim();
  const rows = await query<Student>("SELECT * FROM students WHERE nim = $1", [cleanNim]);
  return rows[0] || null;
}

export async function getStudentById(id: string): Promise<Student | null> {
  const rows = await query<Student>("SELECT * FROM students WHERE id = $1", [id]);
  return rows[0] || null;
}

export async function createStudent(nim: string, name: string): Promise<Student> {
  const cleanNim = nim.trim();
  const cleanName = name.trim();

  const existing = await getStudentByNim(cleanNim);
  if (existing) {
    throw new Error(`Mahasiswa dengan NIM ${cleanNim} sudah terdaftar.`);
  }

  const id = crypto.randomUUID();
  const rows = await query<Student>(
    "INSERT INTO students (id, nim, name) VALUES ($1, $2, $3) RETURNING *",
    [id, cleanNim, cleanName]
  );
  return rows[0];
}

export async function updateStudent(id: string, nim: string, name: string): Promise<Student> {
  const cleanNim = nim.trim();
  const cleanName = name.trim();

  // Check unique NIM conflict
  const existingWithNim = await getStudentByNim(cleanNim);
  if (existingWithNim && existingWithNim.id !== id) {
    throw new Error(`NIM ${cleanNim} sudah digunakan oleh mahasiswa lain.`);
  }

  const rows = await query<Student>(
    "UPDATE students SET nim = $1, name = $2 WHERE id = $3 RETURNING *",
    [cleanNim, cleanName, id]
  );
  if (rows.length === 0) {
    throw new Error("Mahasiswa tidak ditemukan.");
  }
  return rows[0];
}

export async function deleteStudent(id: string): Promise<boolean> {
  await query("DELETE FROM students WHERE id = $1", [id]);
  return true;
}

export async function importStudents(records: { nim: string; name: string }[]): Promise<{
  inserted: number;
  updated: number;
  errors: { row: number; nim?: string; error: string }[];
}> {
  let inserted = 0;
  let updated = 0;
  const errors: { row: number; nim?: string; error: string }[] = [];

  for (let idx = 0; idx < records.length; idx++) {
    const record = records[idx];
    const rowNum = idx + 1;
    const cleanNim = (record.nim || "").toString().trim();
    const cleanName = (record.name || "").toString().trim();

    if (!cleanNim || !cleanName) {
      errors.push({
        row: rowNum,
        nim: cleanNim,
        error: "NIM dan Nama wajib diisi.",
      });
      continue;
    }

    try {
      const existing = await getStudentByNim(cleanNim);
      if (existing) {
        await query("UPDATE students SET name = $1 WHERE id = $2", [cleanName, existing.id]);
        updated++;
      } else {
        await query("INSERT INTO students (id, nim, name) VALUES ($1, $2, $3)", [
          crypto.randomUUID(),
          cleanNim,
          cleanName,
        ]);
        inserted++;
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal menyimpan baris";
      errors.push({ row: rowNum, nim: cleanNim, error: msg });
    }
  }

  return { inserted, updated, errors };
}

// ----------------- SESSIONS -----------------
export async function listSessions(): Promise<Session[]> {
  return await query<Session>(`
    SELECT s.*, 
      (SELECT COUNT(*)::int FROM attendance a WHERE a.session_id = s.id) as total_attendance
    FROM sessions s
    ORDER BY s.date DESC, s.created_at DESC
  `);
}

export async function getSessionById(id: string): Promise<(Session & { total_attendance: number }) | null> {
  const rows = await query<Session & { total_attendance: number }>(`
    SELECT s.*, 
      (SELECT COUNT(*)::int FROM attendance a WHERE a.session_id = s.id) as total_attendance
    FROM sessions s
    WHERE s.id = $1
  `, [id]);
  return rows[0] || null;
}

export async function createSession(data: {
  title: string;
  date: string;
  note?: string;
}): Promise<Session> {
  const id = crypto.randomUUID();
  await query(`
    INSERT INTO sessions (id, title, date, note, status)
    VALUES ($1, $2, $3, $4, 'active')
  `, [id, data.title.trim(), data.date.trim(), data.note?.trim() || null]);

  const created = await getSessionById(id);
  if (!created) {
    throw new Error("Gagal membuat sesi.");
  }
  return created;
}

export async function updateSessionStatus(id: string, status: "active" | "closed"): Promise<Session> {
  await query("UPDATE sessions SET status = $1 WHERE id = $2", [status, id]);
  const updated = await getSessionById(id);
  if (!updated) {
    throw new Error("Sesi tidak ditemukan.");
  }
  return updated;
}

export async function updateSession(
  id: string,
  data: { title?: string; date?: string; note?: string; status?: "active" | "closed" }
): Promise<Session> {
  const current = await getSessionById(id);
  if (!current) {
    throw new Error("Sesi tidak ditemukan.");
  }

  const title = data.title !== undefined ? data.title.trim() : current.title;
  const date = data.date !== undefined ? data.date.trim() : current.date;
  const note = data.note !== undefined ? data.note.trim() : current.note;
  const status = data.status !== undefined ? data.status : current.status;

  await query(`
    UPDATE sessions
    SET title = $1, date = $2, note = $3, status = $4
    WHERE id = $5
  `, [title, date, note || null, status, id]);

  const updated = await getSessionById(id);
  return updated!;
}

export async function deleteSession(id: string): Promise<boolean> {
  await query("DELETE FROM sessions WHERE id = $1", [id]);
  return true;
}

// ----------------- ATTENDANCE -----------------
export async function listAttendanceBySession(sessionId: string): Promise<Attendance[]> {
  return await query<Attendance>(`
    SELECT * FROM attendance
    WHERE session_id = $1
    ORDER BY scanned_at DESC
  `, [sessionId]);
}

export async function recordAttendance(
  sessionId: string,
  rawNim: string,
  allowAutoRegisterName?: string
): Promise<AttendanceResult> {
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

  // If student not found but admin provided name for quick register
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

  // 2. Check if already attended
  const existingRows = await query<Attendance>(`
    SELECT * FROM attendance
    WHERE session_id = $1 AND nim = $2
  `, [sessionId, cleanNim]);

  if (existingRows.length > 0) {
    const existingAtt = existingRows[0];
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

  // 3. Insert attendance
  const id = crypto.randomUUID();
  const createdRows = await query<Attendance>(`
    INSERT INTO attendance (id, session_id, nim, name)
    VALUES ($1, $2, $3, $4)
    RETURNING *
  `, [id, sessionId, student.nim, student.name]);

  const created = createdRows[0];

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
  await query("DELETE FROM attendance WHERE session_id = $1 AND nim = $2", [sessionId, nim]);
  return true;
}

export function getProdiFromNim(nim: string): string {
  const clean = (nim || "").trim();
  if (clean.length >= 5 && clean.startsWith("1")) {
    const code = clean.substring(3, 5);
    const prodiMap: Record<string, string> = {
      "14": "Teknik Informatika",
      "12": "Teknik Geofisika",
      "25": "Teknik Lingkungan",
      "16": "Matematika",
      "11": "Teknik Sipil",
      "13": "Teknik Elektro",
      "15": "Teknik Geomatika",
      "17": "Fisika",
      "18": "Kimia",
      "19": "Biologi",
      "21": "Teknik Kimia",
      "22": "Teknik Industri",
      "23": "Perencanaan Wilayah & Kota",
      "24": "Arsitektur",
      "26": "Teknik Kelautan",
      "27": "Desain Komunikasi Visual",
      "28": "Sains Aktuaria",
      "29": "Rekayasa Kehutanan",
      "30": "Teknik Biomedis",
      "31": "Rekayasa Instrumentasi & Otomasi",
      "32": "Teknik Perminyakan",
      "33": "Sains Data",
      "01": "Teknik Informatika",
    };
    if (prodiMap[code]) return prodiMap[code];
  }
  return "Teknik & Sains";
}

export function getAngkatanFromNim(nim: string): string {
  const clean = (nim || "").trim();
  if (clean.startsWith("1") && clean.length >= 3) {
    return "20" + clean.substring(1, 3);
  }
  if (clean.length >= 2) {
    const prefix = clean.substring(0, 2);
    if (["20", "21", "22", "23", "24", "25", "26"].includes(prefix)) {
      return "20" + prefix;
    }
  }
  return "2024";
}
