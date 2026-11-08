import { getDb, Student, Session, Attendance, Admin } from "./db";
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
export function findAdminByEmail(email: string): Admin | null {
  const db = getDb();
  const stmt = db.prepare("SELECT * FROM admins WHERE lower(email) = lower(?)");
  const row = stmt.get(email.trim()) as Admin | undefined;
  return row || null;
}

export function findAdminById(id: string): Admin | null {
  const db = getDb();
  const stmt = db.prepare("SELECT * FROM admins WHERE id = ?");
  const row = stmt.get(id) as Admin | undefined;
  return row || null;
}

// ----------------- STUDENTS -----------------
export function listStudents(search?: string): Student[] {
  const db = getDb();
  if (search && search.trim()) {
    const q = `%${search.trim()}%`;
    const stmt = db.prepare(`
      SELECT * FROM students 
      WHERE nim LIKE ? OR name LIKE ? 
      ORDER BY nim ASC
    `);
    return stmt.all(q, q) as unknown as Student[];
  }

  const stmt = db.prepare("SELECT * FROM students ORDER BY nim ASC");
  return stmt.all() as unknown as Student[];
}

export function getStudentByNim(nim: string): Student | null {
  const db = getDb();
  const cleanNim = nim.trim();
  const stmt = db.prepare("SELECT * FROM students WHERE nim = ?");
  const row = stmt.get(cleanNim) as Student | undefined;
  return row || null;
}

export function getStudentById(id: string): Student | null {
  const db = getDb();
  const stmt = db.prepare("SELECT * FROM students WHERE id = ?");
  const row = stmt.get(id) as Student | undefined;
  return row || null;
}

export function createStudent(nim: string, name: string): Student {
  const db = getDb();
  const cleanNim = nim.trim();
  const cleanName = name.trim();

  const existing = getStudentByNim(cleanNim);
  if (existing) {
    throw new Error(`Mahasiswa dengan NIM ${cleanNim} sudah terdaftar.`);
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const stmt = db.prepare(`
    INSERT INTO students (id, nim, name, created_at)
    VALUES (?, ?, ?, datetime('now', 'localtime'))
  `);
  stmt.run(id, cleanNim, cleanName);

  return { id, nim: cleanNim, name: cleanName, created_at: now };
}

export function updateStudent(id: string, nim: string, name: string): Student {
  const db = getDb();
  const cleanNim = nim.trim();
  const cleanName = name.trim();

  // Check unique NIM conflict
  const existingWithNim = getStudentByNim(cleanNim);
  if (existingWithNim && existingWithNim.id !== id) {
    throw new Error(`NIM ${cleanNim} sudah digunakan oleh mahasiswa lain.`);
  }

  const stmt = db.prepare(`
    UPDATE students
    SET nim = ?, name = ?
    WHERE id = ?
  `);
  stmt.run(cleanNim, cleanName, id);

  const updated = getStudentById(id);
  if (!updated) {
    throw new Error("Mahasiswa tidak ditemukan.");
  }
  return updated;
}

export function deleteStudent(id: string): boolean {
  const db = getDb();
  const stmt = db.prepare("DELETE FROM students WHERE id = ?");
  stmt.run(id);
  return true;
}

export function getStudentsCount(): number {
  const db = getDb();
  const stmt = db.prepare("SELECT COUNT(*) as count FROM students");
  const res = stmt.get() as { count: number } | undefined;
  return res?.count || 0;
}

export function importStudents(records: { nim: string; name: string }[]): {
  inserted: number;
  updated: number;
  errors: { row: number; nim?: string; error: string }[];
} {
  const db = getDb();
  let inserted = 0;
  let updated = 0;
  const errors: { row: number; nim?: string; error: string }[] = [];

  const findStmt = db.prepare("SELECT id FROM students WHERE nim = ?");
  const insertStmt = db.prepare(`
    INSERT INTO students (id, nim, name, created_at)
    VALUES (?, ?, ?, datetime('now', 'localtime'))
  `);
  const updateStmt = db.prepare(`
    UPDATE students SET name = ? WHERE id = ?
  `);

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

    try {
      const existing = findStmt.get(cleanNim) as { id: string } | undefined;
      if (existing) {
        updateStmt.run(cleanName, existing.id);
        updated++;
      } else {
        insertStmt.run(crypto.randomUUID(), cleanNim, cleanName);
        inserted++;
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal menyimpan baris";
      errors.push({ row: rowNum, nim: cleanNim, error: msg });
    }
  });

  return { inserted, updated, errors };
}

// ----------------- SESSIONS -----------------
export function listSessions(): Session[] {
  const db = getDb();
  const stmt = db.prepare(`
    SELECT s.*, 
      (SELECT COUNT(*) FROM attendance a WHERE a.session_id = s.id) as total_attendance
    FROM sessions s
    ORDER BY s.date DESC, s.created_at DESC
  `);
  return stmt.all() as unknown as Session[];
}

export function getSessionById(id: string): (Session & { total_attendance: number }) | null {
  const db = getDb();
  const stmt = db.prepare(`
    SELECT s.*, 
      (SELECT COUNT(*) FROM attendance a WHERE a.session_id = s.id) as total_attendance
    FROM sessions s
    WHERE s.id = ?
  `);
  const row = stmt.get(id) as (Session & { total_attendance: number }) | undefined;
  return row || null;
}

export function createSession(data: {
  title: string;
  date: string;
  note?: string;
}): Session {
  const db = getDb();
  const id = crypto.randomUUID();
  const stmt = db.prepare(`
    INSERT INTO sessions (id, title, date, note, status, created_at)
    VALUES (?, ?, ?, ?, 'active', datetime('now', 'localtime'))
  `);
  stmt.run(id, data.title.trim(), data.date.trim(), data.note?.trim() || null);

  const created = getSessionById(id);
  if (!created) {
    throw new Error("Gagal membuat sesi.");
  }
  return created;
}

export function updateSessionStatus(id: string, status: "active" | "closed"): Session {
  const db = getDb();
  const stmt = db.prepare("UPDATE sessions SET status = ? WHERE id = ?");
  stmt.run(status, id);

  const updated = getSessionById(id);
  if (!updated) {
    throw new Error("Sesi tidak ditemukan.");
  }
  return updated;
}

export function updateSession(
  id: string,
  data: { title?: string; date?: string; note?: string; status?: "active" | "closed" }
): Session {
  const db = getDb();
  const current = getSessionById(id);
  if (!current) {
    throw new Error("Sesi tidak ditemukan.");
  }

  const title = data.title !== undefined ? data.title.trim() : current.title;
  const date = data.date !== undefined ? data.date.trim() : current.date;
  const note = data.note !== undefined ? data.note.trim() : current.note;
  const status = data.status !== undefined ? data.status : current.status;

  const stmt = db.prepare(`
    UPDATE sessions
    SET title = ?, date = ?, note = ?, status = ?
    WHERE id = ?
  `);
  stmt.run(title, date, note || null, status, id);

  return getSessionById(id)!;
}

export function deleteSession(id: string): boolean {
  const db = getDb();
  const stmt = db.prepare("DELETE FROM sessions WHERE id = ?");
  stmt.run(id);
  return true;
}

// ----------------- ATTENDANCE -----------------
export function listAttendanceBySession(sessionId: string): Attendance[] {
  const db = getDb();
  const stmt = db.prepare(`
    SELECT * FROM attendance
    WHERE session_id = ?
    ORDER BY scanned_at DESC
  `);
  return stmt.all(sessionId) as unknown as Attendance[];
}

export function recordAttendance(
  sessionId: string,
  rawNim: string,
  allowAutoRegisterName?: string
): AttendanceResult {
  const db = getDb();
  const session = getSessionById(sessionId);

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
  let student = getStudentByNim(cleanNim);

  // If student not found but admin provided name for quick register
  if (!student && allowAutoRegisterName && allowAutoRegisterName.trim()) {
    try {
      student = createStudent(cleanNim, allowAutoRegisterName.trim());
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
  const checkAttStmt = db.prepare(`
    SELECT * FROM attendance
    WHERE session_id = ? AND nim = ?
  `);
  const existingAtt = checkAttStmt.get(sessionId, cleanNim) as Attendance | undefined;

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

  // 3. Insert attendance
  const id = crypto.randomUUID();
  const insertStmt = db.prepare(`
    INSERT INTO attendance (id, session_id, nim, name, scanned_at)
    VALUES (?, ?, ?, ?, datetime('now', 'localtime'))
  `);
  insertStmt.run(id, sessionId, student.nim, student.name);

  // Fetch created
  const getCreatedStmt = db.prepare("SELECT * FROM attendance WHERE id = ?");
  const created = getCreatedStmt.get(id) as unknown as Attendance;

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

export function deleteAttendance(sessionId: string, nim: string): boolean {
  const db = getDb();
  const stmt = db.prepare("DELETE FROM attendance WHERE session_id = ? AND nim = ?");
  stmt.run(sessionId, nim);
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
