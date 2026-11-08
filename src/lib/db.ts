import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import fs from "node:fs";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";

export interface Student {
  id: string;
  nim: string;
  name: string;
  created_at: string;
}

export interface Session {
  id: string;
  title: string;
  date: string;
  note: string | null;
  status: "active" | "closed";
  created_at: string;
  total_attendance?: number;
}

export interface Attendance {
  id: string;
  session_id: string;
  nim: string;
  name: string;
  scanned_at: string;
}

export interface Admin {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  created_at: string;
}

let dbInstance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (dbInstance) {
    return dbInstance;
  }

  const dataDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const dbPath = path.join(dataDir, "presensi.sqlite");
  const db = new DatabaseSync(dbPath);

  // Enable WAL and Foreign Keys
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");

  initSchema(db);
  seedInitialData(db);

  dbInstance = db;
  return db;
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admins (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS students (
      id TEXT PRIMARY KEY,
      nim TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      date TEXT NOT NULL,
      note TEXT,
      status TEXT CHECK(status IN ('active', 'closed')) DEFAULT 'active',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS attendance (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
      nim TEXT NOT NULL,
      name TEXT NOT NULL,
      scanned_at TEXT DEFAULT (datetime('now', 'localtime')),
      UNIQUE(session_id, nim)
    );

    CREATE INDEX IF NOT EXISTS idx_students_nim ON students(nim);
    CREATE INDEX IF NOT EXISTS idx_attendance_session ON attendance(session_id);
    CREATE INDEX IF NOT EXISTS idx_attendance_nim ON attendance(nim);
  `);
}

function seedInitialData(db: DatabaseSync) {
  // Check if admin exists
  const checkAdmin = db.prepare("SELECT count(*) as count FROM admins");
  const adminRow = checkAdmin.get() as { count: number };

  if (adminRow.count === 0) {
    const defaultPasswordHash = bcrypt.hashSync("admin123", 10);
    const insertAdmin = db.prepare(`
      INSERT INTO admins (id, email, password_hash, name, created_at)
      VALUES (?, ?, ?, ?, datetime('now', 'localtime'))
    `);
    insertAdmin.run(
      crypto.randomUUID(),
      "admin@presensi.ac.id",
      defaultPasswordHash,
      "Administrator Utama"
    );
  }

  // Check if students exist
  const checkStudents = db.prepare("SELECT count(*) as count FROM students");
  const studentRow = checkStudents.get() as { count: number };

  if (studentRow.count === 0) {
    const insertStudent = db.prepare(`
      INSERT INTO students (id, nim, name, created_at)
      VALUES (?, ?, ?, datetime('now', 'localtime'))
    `);

    const initialStudents = [
      { nim: "220101001", name: "Ahmad Rizky Pratama" },
      { nim: "220101002", name: "Bunga Citra Lestari" },
      { nim: "220101003", name: "Candra Wijaya" },
      { nim: "220101004", name: "Dewi Sartika Putri" },
      { nim: "220101005", name: "Eko Prasetyo Nugroho" },
      { nim: "220101006", name: "Fajar Maulana" },
      { nim: "220101007", name: "Gita Gutawa Nurhaliza" },
      { nim: "220101008", name: "Hafidz Nur Syamsi" },
      { nim: "220101009", name: "Indah Permatasari" },
      { nim: "220101010", name: "Joko Supriyanto" },
      { nim: "220101011", name: "Kirana Anindya" },
      { nim: "220101012", name: "Lukman Hakim" },
      { nim: "220101013", name: "Maya Safitri" },
      { nim: "220101014", name: "Nanda Kurniawan" },
      { nim: "220101015", name: "Olivia Rahmadhani" },
    ];

    for (const s of initialStudents) {
      insertStudent.run(crypto.randomUUID(), s.nim, s.name);
    }
  }

  // Check if any session exists
  const checkSessions = db.prepare("SELECT count(*) as count FROM sessions");
  const sessionRow = checkSessions.get() as { count: number };

  if (sessionRow.count === 0) {
    const today = new Date().toISOString().split("T")[0];
    const insertSession = db.prepare(`
      INSERT INTO sessions (id, title, date, note, status, created_at)
      VALUES (?, ?, ?, ?, 'active', datetime('now', 'localtime'))
    `);
    const sessionId = crypto.randomUUID();
    insertSession.run(
      sessionId,
      "Kuliah Pemrograman Web - Pertemuan 1",
      today,
      "Sesi presensi perkuliahan regular di Lab Komputer"
    );

    // Add 2 initial attendance for demonstration
    const insertAtt = db.prepare(`
      INSERT INTO attendance (id, session_id, nim, name, scanned_at)
      VALUES (?, ?, ?, ?, datetime('now', 'localtime'))
    `);
    insertAtt.run(crypto.randomUUID(), sessionId, "220101001", "Ahmad Rizky Pratama");
    insertAtt.run(crypto.randomUUID(), sessionId, "220101002", "Bunga Citra Lestari");
  }
}
