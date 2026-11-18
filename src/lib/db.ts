import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  type Firestore,
} from "firebase/firestore";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { getDbInstance } from "./firebase";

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
  /** Sesi bawaan sistem: tidak bisa dihapus, hanya bisa ditutup/dibuka. */
  locked?: boolean;
  /** Urutan tampil untuk sesi terkunci (kecil di atas). */
  sort_order?: number;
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
export function isLockedSession(session: { id: string; locked?: boolean }): boolean {
  return session.locked === true || LOCKED_SESSION_IDS.has(session.id);
}

/** Nama koleksi Cloud Firestore. */
export const COLLECTIONS = {
  admins: "admins",
  students: "students",
  sessions: "sessions",
  attendance: "attendance",
} as const;

/**
 * ID dokumen attendance bersifat deterministik supaya kombinasi
 * (session_id, nim) tetap unik seperti UNIQUE(session_id, nim) di SQLite.
 */
export function attendanceDocId(sessionId: string, nim: string): string {
  return `${sessionId}_${nim.trim()}`;
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/**
 * Format waktu lokal `YYYY-MM-DD HH:MM:SS`, sama dengan
 * `datetime('now', 'localtime')` di SQLite agar parsing waktu di frontend tidak berubah.
 */
export function nowLocalSqlString(date: Date = new Date()): string {
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  );
}

/** Format tanggal lokal `YYYY-MM-DD`. */
export function todayLocalDateString(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Instance Cloud Firestore (Web SDK) yang dipakai seluruh API route. */
export function getDb(): Firestore {
  return getDbInstance();
}

let seedPromise: Promise<void> | null = null;

/** Seed awal hanya sekali per proses, dan hanya bila koleksi masih kosong. */
export function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = seedInitialData().catch((error) => {
      // Reset agar percobaan berikutnya masih bisa mencoba lagi.
      seedPromise = null;
      throw error;
    });
  }
  return seedPromise;
}

async function isCollectionEmpty(name: string): Promise<boolean> {
  const snapshot = await getDocs(collection(getDb(), name));
  return snapshot.empty;
}

/** Ambil satu dokumen, `null` bila tidak ditemukan. */
export async function getDocData<T>(collectionName: string, id: string): Promise<T | null> {
  const snapshot = await getDoc(doc(getDb(), collectionName, id));
  return snapshot.exists() ? (snapshot.data() as T) : null;
}

export async function setDocData(
  collectionName: string,
  id: string,
  data: Record<string, unknown>
): Promise<void> {
  await setDoc(doc(getDb(), collectionName, id), data);
}

export async function removeDoc(collectionName: string, id: string): Promise<void> {
  await deleteDoc(doc(getDb(), collectionName, id));
}

/**
 * Pastikan 4 sesi tetap selalu ada dan bertanda `locked`.
 * Aman dipanggil berulang — hanya menulis bila dokumen belum ada / belum terkunci.
 */
async function ensureLockedSessions(): Promise<void> {
  const db = getDb();
  const now = nowLocalSqlString();
  const today = todayLocalDateString();

  for (const fixed of LOCKED_SESSIONS) {
    const ref = doc(db, COLLECTIONS.sessions, fixed.id);
    const snapshot = await getDoc(ref);

    if (!snapshot.exists()) {
      await setDoc(ref, {
        id: fixed.id,
        title: fixed.title,
        date: today,
        note: fixed.note,
        status: "active",
        created_at: now,
        locked: true,
        sort_order: fixed.sort_order,
      });
      continue;
    }

    const data = snapshot.data() as Record<string, unknown>;
    if (data.locked !== true || data.sort_order !== fixed.sort_order) {
      await setDoc(
        ref,
        { ...data, locked: true, sort_order: fixed.sort_order },
        { merge: true }
      );
    }
  }
}

async function seedInitialData(): Promise<void> {
  const db = getDb();

  if (await isCollectionEmpty(COLLECTIONS.admins)) {
    const id = crypto.randomUUID();
    await setDoc(doc(db, COLLECTIONS.admins, id), {
      id,
      email: "admin@presensi.ac.id",
      password_hash: bcrypt.hashSync("admin123", 10),
      name: "Administrator Utama",
      created_at: nowLocalSqlString(),
    });
  }

  if (await isCollectionEmpty(COLLECTIONS.students)) {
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

    const now = nowLocalSqlString();
    for (const student of initialStudents) {
      const id = crypto.randomUUID();
      await setDoc(doc(db, COLLECTIONS.students, id), {
        id,
        nim: student.nim,
        name: student.name,
        created_at: now,
      });
    }
  }

  // Sesi tetap: selalu dipastikan ada, walau koleksi sesi sudah berisi data lain.
  await ensureLockedSessions();
}
